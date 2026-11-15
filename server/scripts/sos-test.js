// SOS check. Run from the server folder, with the server running, after
// race-test.js has created the test accounts:
//   node scripts/sos-test.js
// The trigger limiter allows 10 alerts per 10 minutes per user. This script uses 5 per run,
// so run it at most twice in that time, or restart the server to reset the counters.

const API_URL = process.env.API_URL || 'http://localhost:5000'
const PASSWORD = 'RaceTest#2026'

async function call(method, path, { token, body } = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      const data = await res.json().catch(() => ({}))
      return { status: res.status, data }
    } catch (err) {
      if (attempt === 3) throw err
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }
}

async function login(label) {
  const email = `race.${label}@example.com`
  const res = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } })
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email} (${res.status}). Run scripts/race-test.js first.`)
  }
  return { token: res.data.token, id: res.data.user.id }
}

let failed = 0
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}`)
  if (!ok) failed++
}

const driver = await login('driver')
const rider1 = await login('rider1')
const rider2 = await login('rider2')

const ride = await call('POST', '/api/rides', {
  token: driver.token,
  body: {
    origin: { lat: 26.8467, lng: 80.9462, address: 'Hazratganj, Lucknow' },
    destination: { lat: 26.831, lng: 80.923, address: 'Charbagh, Lucknow' },
    departureTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    seatsTotal: 3,
    pricePerSeat: 40,
  },
})
if (ride.status !== 201) throw new Error(`Could not post ride: ${JSON.stringify(ride.data)}`)
const rideId = ride.data._id

const booking = await call('POST', '/api/bookings', {
  token: rider1.token,
  body: { rideId, seats: 1 },
})
if (booking.status !== 201) throw new Error(`Could not book: ${JSON.stringify(booking.data)}`)

const trigger = (token, body) => call('POST', '/api/sos/trigger', { token, body })
const track = (linkToken) => call('GET', `/api/sos/track/${linkToken}`)
const update = (token, id, body) => call('PUT', `/api/sos/${id}/location`, { token, body })
const resolve = (token, id) => call('PUT', `/api/sos/${id}/resolve`, { token })

check('no token is rejected (401)', (await trigger(undefined, { rideId })).status === 401)
const stranger = await trigger(rider2.token, { rideId })
check('a user who is not on the ride gets 404', stranger.status === 404)
if (stranger.status !== 404) console.log('      got:', stranger.status, JSON.stringify(stranger.data))
const badLat = await trigger(rider1.token, { rideId, lat: 95, lng: 80 })
check(
  'invalid coordinates are rejected (400), naming the lat field',
  badLat.status === 400 && badLat.data.details?.some((d) => d.field === 'lat')
)
const halfPair = await trigger(rider1.token, { rideId, lat: 26.8 })
check(
  'lat without lng is rejected (400) with a clear message',
  halfPair.status === 400 &&
    halfPair.data.details?.some((d) => d.message.includes('both lat and lng'))
)

const first = await trigger(rider1.token, { rideId, lat: 26.8467, lng: 80.9462 })
check('the rider raises an alert (201) and gets a link token', first.status === 201 && Boolean(first.data.linkToken))
if (first.status !== 201) {
  console.log('      got:', first.status, JSON.stringify(first.data))
  console.log('Stopping here: the later checks depend on this alert.')
  process.exit(1)
}

const again = await trigger(rider1.token, { rideId })
check('pressing again returns the same alert, not a second one', again.data.id === first.data.id)

const view = await track(first.data.linkToken)
check(
  'anyone with the link can see the location, without logging in',
  view.status === 200 && view.data.status === 'active' && view.data.location?.lat === 26.8467
)
check(
  'the link shows only a first name',
  typeof view.data.name === 'string' && !view.data.name.includes(' ')
)
check('the link reveals no email address', !JSON.stringify(view.data).includes('@'))

const [alertId, signature] = first.data.linkToken.split('.')
const forged = `${alertId}.${signature.slice(0, -1)}${signature.endsWith('0') ? '1' : '0'}`
check('a link with a changed signature is rejected (404)', (await track(forged)).status === 404)
check('a made-up link is rejected (404)', (await track('abc.def')).status === 404)

check(
  'the owner can send a new location',
  (await update(rider1.token, first.data.id, { lat: 26.85, lng: 80.95 })).status === 200
)
check(
  'the link now shows the newer location',
  (await track(first.data.linkToken)).data.location?.lat === 26.85
)
check(
  'someone else cannot update the location (404)',
  (await update(driver.token, first.data.id, { lat: 1, lng: 1 })).status === 404
)
check(
  'out-of-range coordinates are rejected (400)',
  (await update(rider1.token, first.data.id, { lat: 200, lng: 1 })).status === 400
)

check(
  'someone else cannot end the alert (404)',
  (await resolve(driver.token, first.data.id)).status === 404
)
check('the owner ends the alert (200)', (await resolve(rider1.token, first.data.id)).status === 200)

const ended = await track(first.data.linkToken)
check(
  'after it ends, the link stops showing a location',
  ended.status === 200 && ended.data.status === 'resolved' && !('location' in ended.data)
)
check(
  'the location cannot be updated after it ends (404)',
  (await update(rider1.token, first.data.id, { lat: 26.86, lng: 80.96 })).status === 404
)

const second = await trigger(rider1.token, { rideId })
check(
  'a new alert can be raised afterwards, with a new id',
  second.status === 201 && second.data.id !== first.data.id
)
const active = await call('GET', '/api/sos/active', { token: rider1.token })
check('GET /active returns the current alert', active.data?.id === second.data.id)

const noCoords = await trigger(driver.token, { rideId })
check('an alert can be raised without a location (201)', noCoords.status === 201)
check(
  'and the link says the location is not known yet',
  (await track(noCoords.data.linkToken)).data.location === null
)
await resolve(driver.token, noCoords.data.id)

const burst = await Promise.all(Array.from({ length: 4 }, () => trigger(driver.token, { rideId })))
const ids = new Set(burst.map((r) => r.data.id))
check(
  'four simultaneous presses create exactly one alert',
  burst.every((r) => r.status === 201) && ids.size === 1
)

// Tidy up so the test accounts do not keep active alerts
await resolve(rider1.token, second.data.id)
await resolve(driver.token, [...ids][0])

console.log(failed === 0 ? 'ALL PASSED' : `${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)