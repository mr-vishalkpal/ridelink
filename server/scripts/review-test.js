// Review-flow check. Run from the server folder, with the server running,
// after race-test.js has created the test accounts:
//   node --env-file=.env scripts/review-test.js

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

const ride = await call('POST', '/api/rides', {
  token: driver,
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

const booking = await call('POST', '/api/bookings', { token: rider1, body: { rideId, seats: 1 } })
if (booking.status !== 201) throw new Error(`Could not book: ${JSON.stringify(booking.data)}`)
const bookingId = booking.data._id

const review = (token, extra = {}) =>
  call('POST', '/api/reviews', { token, body: { bookingId, rating: 5, ...extra } })

check('review before the ride is completed is rejected (409)', (await review(rider1)).status === 409)

const early = await call('PUT', `/api/rides/${rideId}/complete`, { token: driver })
check('completing a ride before it departs is rejected (409)', early.status === 409)

// Simulate time passing: move the departure into the past, directly in the database
await connectDB()
await Ride.updateOne({ _id: rideId }, { departureTime: new Date(Date.now() - 60 * 60 * 1000) })

const byRider = await call('PUT', `/api/rides/${rideId}/complete`, { token: rider1 })
check('a rider cannot complete a ride (403)', byRider.status === 403)

const done = await call('PUT', `/api/rides/${rideId}/complete`, { token: driver })
check('the driver completes the ride (200)', done.status === 200 && done.data.status === 'completed')

const mine = await call('GET', '/api/rides/mine', { token: driver })
check(
  "the driver's own ride list includes it",
  Array.isArray(mine.data) && mine.data.some((r) => r._id === rideId)
)
check(
  "a rider cannot open the driver's ride list (403)",
  (await call('GET', '/api/rides/mine', { token: rider1 })).status === 403
)

const myBookings = await call('GET', '/api/bookings/me', { token: rider1 })
const found = Array.isArray(myBookings.data) && myBookings.data.find((b) => b._id === bookingId)
check('the booking is now completed', found && found.status === 'completed')

const cancelDone = await call('PUT', `/api/bookings/${bookingId}/cancel`, { token: rider1 })
check('a completed booking cannot be cancelled (409)', cancelDone.status === 409)

check('someone outside the booking gets 404', (await review(rider2)).status === 404)
check('a rating of 6 is rejected (400)', (await review(rider1, { rating: 6 })).status === 400)

check('the rider reviews the driver (201)', (await review(rider1, { comment: 'Smooth ride' })).status === 201)
check('a second review from the same person is rejected (409)', (await review(rider1)).status === 409)
check('the driver reviews the rider (201)', (await review(driver, { rating: 4 })).status === 201)

const driverMe = await call('GET', '/api/users/me', { token: driver })
check(
  "the driver's rating was updated",
  driverMe.data.ratingCount >= 1 && driverMe.data.avgRating >= 1 && driverMe.data.avgRating <= 5
)
const riderMe = await call('GET', '/api/users/me', { token: rider1 })
check("the rider's rating was updated", riderMe.data.ratingCount >= 1 && riderMe.data.avgRating >= 1)

await mongoose.disconnect()
console.log(failed === 0 ? 'ALL PASSED' : `${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)