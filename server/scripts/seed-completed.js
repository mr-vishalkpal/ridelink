// Creates a completed booking for race.rider1 that has not been reviewed yet,
// so you can try the Rate button. Run from the server folder, with the server running,
// after race-test.js has created the test accounts:
//   node --env-file=.env scripts/seed-completed.js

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

const driver = await login('driver')
const rider = await login('rider1')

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

const booking = await call('POST', '/api/bookings', {
  token: rider,
  body: { rideId: ride.data._id, seats: 1 },
})
if (booking.status !== 201) throw new Error(`Could not book: ${JSON.stringify(booking.data)}`)

// Simulate time passing: move the departure into the past, directly in the database
await connectDB()
await Ride.updateOne(
  { _id: ride.data._id },
  { departureTime: new Date(Date.now() - 60 * 60 * 1000) }
)
await mongoose.disconnect()

const done = await call('PUT', `/api/rides/${ride.data._id}/complete`, { token: driver })
if (done.status !== 200) throw new Error(`Could not complete: ${JSON.stringify(done.data)}`)

console.log('Done. Log in as race.rider1@example.com and open My bookings.')