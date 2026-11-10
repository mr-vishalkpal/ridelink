// Self-contained race test. Run from the server folder, with the server running:
//   node scripts/race-test.js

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

// Logs in; if the test account doesn't exist yet, registers it first
async function getToken(label, role) {
  const email = `race.${label}@example.com`
  let login = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } })

  if (login.status === 401) {
    const reg = await call('POST', '/api/auth/register', {
      body: { name: `Race ${label}`, email, password: PASSWORD, phone: '9876543210', role },
    })
    if (reg.status !== 201) {
      throw new Error(`Could not register ${email}: ${reg.status} ${JSON.stringify(reg.data)}`)
    }
    login = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } })
  }

  if (login.status !== 200) {
    throw new Error(`Could not log in ${email}: ${login.status} ${JSON.stringify(login.data)}`)
  }
  return login.data.token
}

const driverToken = await getToken('driver', 'driver')
const rider1Token = await getToken('rider1', 'rider')
const rider2Token = await getToken('rider2', 'rider')

const departure = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
const ride = await call('POST', '/api/rides', {
  token: driverToken,
  body: {
    origin: { lat: 26.8467, lng: 80.9462, address: 'Hazratganj, Lucknow' },
    destination: { lat: 26.831, lng: 80.923, address: 'Charbagh, Lucknow' },
    departureTime: departure,
    seatsTotal: 1,
    pricePerSeat: 40,
  },
})

if (ride.status !== 201) {
  console.log('Could not post the ride:', ride.status, ride.data)
  process.exit(1)
}

const rideId = ride.data._id
console.log(`Posted a one-seat ride: ${rideId}`)

// Both bookings are sent at the same instant
const results = await Promise.all(
  [rider1Token, rider2Token].map((token) =>
    call('POST', '/api/bookings', { token, body: { rideId, seats: 1 } })
  )
)

results.forEach((r, i) => console.log(`rider ${i + 1}: ${r.status} ${r.data.error || 'booked'}`))

const booked = results.filter((r) => r.status === 201).length
console.log(
  booked === 1 ? 'PASS: exactly one rider got the seat' : `FAIL: ${booked} riders got the seat`
)
process.exit(booked === 1 ? 0 : 1)