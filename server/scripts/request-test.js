// Ride-request check. Run from the server folder, with the server running:
//   node scripts/request-test.js
// It creates the accounts it needs (race.driver2) if they do not exist yet.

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

async function getToken(label, role) {
  const email = `race.${label}@example.com`
  let login = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } })
  if (login.status === 401) {
    const reg = await call('POST', '/api/auth/register', {
      body: { name: `Race ${label}`, email, password: PASSWORD, phone: '9876543210', role },
    })
    if (reg.status !== 201) throw new Error(`Could not register ${email}: ${JSON.stringify(reg.data)}`)
    login = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } })
  }
  if (login.status !== 200) throw new Error(`Could not log in ${email} (${login.status})`)
  return login.data.token
}

let failed = 0
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}`)
  if (!ok) failed++
}

const driver = await getToken('driver', 'driver')
const driver2 = await getToken('driver2', 'driver')
const rider1 = await getToken('rider1', 'rider')
const rider2 = await getToken('rider2', 'rider')

const when = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString()
const near = {
  origin: { lat: 26.8467, lng: 80.9462, address: 'Hazratganj, Lucknow' },
  destination: { lat: 26.831, lng: 80.923, address: 'Charbagh, Lucknow' },
}
const far = {
  origin: { lat: 26.8549, lng: 81.005, address: 'Gomti Nagar, Lucknow' },
  destination: { lat: 26.811, lng: 80.9, address: 'Alambagh, Lucknow' },
}

const post = (token, extra = {}) =>
  call('POST', '/api/requests', {
    token,
    body: { ...near, departureTime: when, seatsNeeded: 1, ...extra },
  })
const search = (token, extra = {}) => {
  const p = new URLSearchParams({
    fromLat: '26.8470',
    fromLng: '80.9460',
    toLat: '26.8312',
    toLng: '80.9228',
    time: when,
    ...extra,
  })
  return call('GET', `/api/requests/search?${p}`, { token })
}
const accept = (token, id, body) => call('POST', `/api/requests/${id}/accept`, { token, body })
const cancel = (token, id) => call('PUT', `/api/requests/${id}/cancel`, { token })
const ids = (res) => (Array.isArray(res.data) ? res.data.map((r) => r._id) : [])

// ---- posting
check(
  'no token is rejected (401)',
  (await call('POST', '/api/requests', { body: { ...near, departureTime: when, seatsNeeded: 1 } })).status === 401
)
check('a driver-only account cannot post a request (403)', (await post(driver)).status === 403)
check(
  'a past departure time is rejected (400)',
  (await post(rider1, { departureTime: new Date(Date.now() - 3600000).toISOString() })).status === 400
)
check('zero seats is rejected (400)', (await post(rider1, { seatsNeeded: 0 })).status === 400)

const nearReq = await post(rider1, { status: 'accepted', driverId: 'abc' })
check(
  'a rider posts a request (201); extra fields are ignored',
  nearReq.status === 201 && nearReq.data.status === 'open' && !nearReq.data.driverId
)
const farReq = await post(rider1, far)
const twoReq = await post(rider1, { seatsNeeded: 2 })
check('far and two-seat requests are posted (201)', farReq.status === 201 && twoReq.status === 201)

// ---- searching
check('a rider-only account cannot search requests (403)', (await search(rider2)).status === 403)
const found = await search(driver)
check('a driver finds the nearby request', ids(found).includes(nearReq.data._id))
check('a request 6 km away is excluded at the 3 km default', !ids(found).includes(farReq.data._id))
const oneSeat = await search(driver, { seats: '1' })
check(
  'a request needing 2 seats is excluded when the driver has 1 free seat',
  ids(oneSeat).includes(nearReq.data._id) && !ids(oneSeat).includes(twoReq.data._id)
)
const hit = Array.isArray(found.data) ? found.data.find((r) => r._id === nearReq.data._id) : null
check(
  'the result shows only the rider first name and rating, no email',
  Boolean(hit?.rider) && !hit.rider.name.includes(' ') && !JSON.stringify(found.data).includes('@')
)
await cancel(rider1, farReq.data._id)
await cancel(rider1, twoReq.data._id)

// ---- accepting: rules
check('a rider-only account cannot accept (403)', (await accept(rider2, nearReq.data._id, { pricePerSeat: 30 })).status === 403)
const priceReq = await post(rider1, { maxPricePerSeat: 30 })
check(
  'a price above the rider maximum is rejected (400)',
  (await accept(driver, priceReq.data._id, { pricePerSeat: 50 })).status === 400
)
await cancel(rider1, priceReq.data._id)
check("someone else cannot cancel your request (404)", (await cancel(rider2, nearReq.data._id)).status === 404)

// ---- accepting: two drivers at the same instant
const raceReq = await post(rider1, { maxPricePerSeat: 60 })
const [a, b] = await Promise.all([
  accept(driver, raceReq.data._id, { pricePerSeat: 35, seatsTotal: 3 }),
  accept(driver2, raceReq.data._id, { pricePerSeat: 35, seatsTotal: 3 }),
])
const statuses = [a.status, b.status].sort()
check('two drivers accept at once: exactly one wins (201 and 409)', statuses[0] === 201 && statuses[1] === 409)
const win = a.status === 201 ? a : b
const winnerToken = a.status === 201 ? driver : driver2

const mine = await call('GET', '/api/requests/mine', { token: rider1 })
const mineReq = Array.isArray(mine.data) ? mine.data.find((r) => r._id === raceReq.data._id) : null
check(
  'the rider sees the request as accepted, with the driver and the ride',
  mineReq?.status === 'accepted' && Boolean(mineReq.driver?.name) && mineReq.rideId === win.data.rideId
)

const bookings = await call('GET', '/api/bookings/me', { token: rider1 })
const booking = Array.isArray(bookings.data)
  ? bookings.data.find((x) => x.ride && x.ride._id === win.data.rideId)
  : null
check(
  'the rider is booked automatically at the agreed fare',
  booking?.status === 'confirmed' && booking.fareCharged === 35
)

const rides = await call('GET', '/api/rides/mine', { token: winnerToken })
const ride = Array.isArray(rides.data) ? rides.data.find((x) => x._id === win.data.rideId) : null
check(
  'the new ride has 3 seats in total and 2 left for other riders',
  ride?.seatsTotal === 3 && ride.seatsAvailable === 2
)
check(
  'an accepted request cannot be cancelled as a request (409)',
  (await cancel(rider1, raceReq.data._id)).status === 409
)

// ---- cancelled requests
const cancelReq = await post(rider1)
check('a rider cancels an open request (200)', (await cancel(rider1, cancelReq.data._id)).status === 200)
check('a cancelled request no longer appears in search', !ids(await search(driver)).includes(cancelReq.data._id))
check(
  'a cancelled request cannot be accepted (409)',
  (await accept(driver, cancelReq.data._id, { pricePerSeat: 30 })).status === 409
)

// ---- limit on open requests
const made = []
for (let i = 0; i < 5; i++) {
  const r = await post(rider2)
  if (r.status === 201) made.push(r.data._id)
}
check('a rider can have 5 open requests', made.length === 5)
check('a sixth open request is refused (409)', (await post(rider2)).status === 409)

// ---- tidy up
for (const id of made) await cancel(rider2, id)
await cancel(rider1, nearReq.data._id)

console.log(failed === 0 ? 'ALL PASSED' : `${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)