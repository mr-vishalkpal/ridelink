// Search check. Run from the server folder, with the server running, after
// race-test.js has created the test accounts:
//   node scripts/search-test.js

const API_URL = process.env.API_URL || 'http://localhost:5000'
const PASSWORD = 'RaceTest#2026'

async function call(method, path, { token, body } = {}) {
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
}

async function login(label) {
  const email = `race.${label}@example.com`
  const res = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } })
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email} (${res.status}). Run scripts/race-test.js first.`)
  }
  return res.data.token
}

const driverToken = await login('driver')
const riderToken = await login('rider1')

const departure = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()

async function postRide(origin, destination) {
  const res = await call('POST', '/api/rides', {
    token: driverToken,
    body: { origin, destination, departureTime: departure, seatsTotal: 3, pricePerSeat: 40 },
  })
  if (res.status !== 201) {
    throw new Error(`Could not post ride: ${res.status} ${JSON.stringify(res.data)}`)
  }
  return res.data._id
}

// Ride "near" matches the search; ride "far" starts about 6 km away
const near = await postRide(
  { lat: 26.8467, lng: 80.9462, address: 'Hazratganj, Lucknow' },
  { lat: 26.831, lng: 80.923, address: 'Charbagh, Lucknow' }
)
const far = await postRide(
  { lat: 26.8549, lng: 81.005, address: 'Gomti Nagar, Lucknow' },
  { lat: 26.811, lng: 80.9, address: 'Alambagh, Lucknow' }
)

function search(token, extra = {}) {
  const params = new URLSearchParams({
    fromLat: '26.8470',
    fromLng: '80.9460',
    toLat: '26.8312',
    toLng: '80.9228',
    time: departure,
    ...extra,
  })
  return call('GET', `/api/rides/search?${params}`, { token })
}

const ids = (res) => (Array.isArray(res.data) ? res.data.map((r) => r._id) : [])

let failed = 0
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}`)
  if (!ok) failed++
}

check('no token is rejected with 401', (await search(undefined)).status === 401)

const basic = await search(riderToken)
check('nearby ride is found', ids(basic).includes(near))
check('ride 6 km from the start is excluded at the 3 km default', !ids(basic).includes(far))

const wide = await search(riderToken, { radiusKm: '10' })
const order = ids(wide)
check(
  'both rides found at 10 km, closer one first',
  order.includes(near) && order.includes(far) && order.indexOf(near) < order.indexOf(far)
)

const tooMany = await search(riderToken, { seats: '4' })
check(
  'asking for 4 seats finds neither (only 3 free)',
  !ids(tooMany).includes(near) && !ids(tooMany).includes(far)
)

check('a driver does not see their own rides', !ids(await search(driverToken)).includes(near))

const otherCity = await search(riderToken, {
  fromLat: '28.6139',
  fromLng: '77.2090',
  toLat: '28.5355',
  toLng: '77.3910',
})
check('a search in another city does not find our rides', !ids(otherCity).includes(near))

const missing = await call('GET', '/api/rides/search?fromLat=26.8470&fromLng=80.9460', {
  token: riderToken,
})
check('missing parameters return 400', missing.status === 400)

console.log(failed === 0 ? 'ALL PASSED' : `${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)