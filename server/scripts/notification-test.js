// Notification check. Run from the server folder, with the server running, after
// race-test.js has created the test accounts:
//   node --env-file=.env scripts/notification-test.js

import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import Ride from '../src/models/Ride.js'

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
  return res.data.token
}

let failed = 0
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}`)
  if (!ok) failed++
}

const driver = await login('driver')
const rider1 = await login('rider1')
const rider2 = await login('rider2')

const unread = async (t) => (await call('GET', '/api/notifications/unread-count', { token: t })).data.unread
const items = async (t) => (await call('GET', '/api/notifications', { token: t })).data.items
const future = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
const route = {
  origin: { lat: 26.8467, lng: 80.9462, address: 'Hazratganj, Lucknow' },
  destination: { lat: 26.831, lng: 80.923, address: 'Charbagh, Lucknow' },
}

async function newRide() {
  const res = await call('POST', '/api/rides', {
    token: driver,
    body: { ...route, departureTime: future(2), seatsTotal: 3, pricePerSeat: 40 },
  })
  if (res.status !== 201) throw new Error(`Could not post ride: ${JSON.stringify(res.data)}`)
  return res.data._id
}

check('no token is rejected (401)', (await call('GET', '/api/notifications')).status === 401)

const first = await call('GET', '/api/notifications', { token: driver })
check(
  'the list returns an unread count and an array of items',
  typeof first.data.unread === 'number' && Array.isArray(first.data.items)
)

// ---- a booking notifies the driver
const d0 = await unread(driver)
const rideA = await newRide()
const bookA = await call('POST', '/api/bookings', { token: rider1, body: { rideId: rideA, seats: 1 } })
const d1 = await unread(driver)
check('a booking notifies the driver (unread goes up by 1)', bookA.status === 201 && d1 === d0 + 1)

const n1 = (await items(driver))[0]
check(
  'it uses the rider first name only, and links to My posts',
  n1.type === 'booking_created' && n1.body.includes('Race') && !n1.body.includes('rider1') && n1.link === '/my-posts'
)
check('another user cannot see it', !(await items(rider2)).some((x) => x._id === n1._id))

// ---- a cancellation notifies the driver
const d2 = await unread(driver)
const cancelRes = await call('PUT', `/api/bookings/${bookA.data._id}/cancel`, { token: rider1 })
check(
  'cancelling a booking notifies the driver',
  cancelRes.status === 200 && (await unread(driver)) === d2 + 1 && (await items(driver))[0].type === 'booking_cancelled'
)

// ---- accepting a request notifies the rider
const r1a = await unread(rider1)
const reqPost = await call('POST', '/api/requests', {
  token: rider1,
  body: { ...route, departureTime: future(3), seatsNeeded: 1, maxPricePerSeat: 60 },
})
const accepted = await call('POST', `/api/requests/${reqPost.data._id}/accept`, {
  token: driver,
  body: { pricePerSeat: 40, seatsTotal: 3 },
})
const nAcc = (await items(rider1))[0]
check(
  'accepting a request notifies the rider and links to My bookings',
  accepted.status === 201 && (await unread(rider1)) === r1a + 1 && nAcc.type === 'request_accepted' && nAcc.link === '/bookings'
)

// ---- completing a ride notifies the riders; a review notifies the driver
const rideB = await newRide()
const bookB = await call('POST', '/api/bookings', { token: rider2, body: { rideId: rideB, seats: 1 } })
await connectDB()
await Ride.updateOne({ _id: rideB }, { departureTime: new Date(Date.now() - 60 * 60 * 1000) })

const r2a = await unread(rider2)
const complete = await call('PUT', `/api/rides/${rideB}/complete`, { token: driver })
const nDone = (await items(rider2))[0]
check(
  'completing a ride notifies the riders to leave a review',
  complete.status === 200 && (await unread(rider2)) === r2a + 1 && nDone.type === 'ride_completed' && nDone.link === '/bookings'
)

const d3 = await unread(driver)
const rev = await call('POST', '/api/reviews', { token: rider2, body: { bookingId: bookB.data._id, rating: 5 } })
const nRev = (await items(driver))[0]
check(
  'a review notifies the person reviewed, with the star rating',
  rev.status === 201 && (await unread(driver)) === d3 + 1 && nRev.type === 'review_received' && nRev.body.includes('5 stars')
)

// ---- reading
const before = await unread(driver)
const mark = await call('PUT', `/api/notifications/${nRev._id}/read`, { token: driver })
check('marking one notification as read lowers the count by 1', mark.status === 200 && (await unread(driver)) === before - 1)
const again = await call('PUT', `/api/notifications/${nRev._id}/read`, { token: driver })
check('marking it again is harmless', again.status === 200 && (await unread(driver)) === before - 1)
check(
  "someone else cannot mark another user's notification (404)",
  (await call('PUT', `/api/notifications/${nRev._id}/read`, { token: rider1 })).status === 404
)
check('an invalid id is rejected (400)', (await call('PUT', '/api/notifications/abc/read', { token: driver })).status === 400)

const all = await call('PUT', '/api/notifications/read-all', { token: driver })
check('read-all clears the unread count', all.status === 200 && (await unread(driver)) === 0)

// ---- shape of the list
const list = await items(driver)
const times = list.map((x) => new Date(x.createdAt).getTime())
check('items are newest first', times.every((t, i) => i === 0 || times[i - 1] >= t))
check('no email address appears in any notification', !JSON.stringify(list).includes('@'))
check('the list holds at most 30 items', list.length <= 30)

await mongoose.disconnect()
console.log(failed === 0 ? 'ALL PASSED' : `${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)