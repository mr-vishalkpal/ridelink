// Chat check. Run from the server folder, with the server running, after
// race-test.js has created the test accounts:
//   node scripts/chat-test.js

import { io } from 'socket.io-client'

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

function connect(token) {
  return new Promise((resolve) => {
    const socket = io(API_URL, { auth: { token }, reconnection: false, transports: ['websocket'] })
    socket.on('connect', () => resolve({ socket, error: null }))
    socket.on('connect_error', (err) => resolve({ socket, error: err.message }))
  })
}

async function emit(socket, event, payload) {
  try {
    return await socket.timeout(3000).emitWithAck(event, payload)
  } catch {
    return { ok: false, error: 'timeout' }
  }
}

function nextMessage(socket) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 3000)
    socket.once('message', (m) => {
      clearTimeout(timer)
      resolve(m)
    })
  })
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
const bookingId = booking.data._id

const noToken = await connect(undefined)
check('connecting without a token is rejected', noToken.error === 'Authentication required')
noToken.socket.close()

const badToken = await connect('not-a-real-token')
check('connecting with a fake token is rejected', badToken.error === 'Authentication required')
badToken.socket.close()

const stranger = (await connect(rider2.token)).socket
const strangerJoin = await emit(stranger, 'join_ride', { rideId })
check('a user with no booking cannot join the room', strangerJoin.ok === false)
stranger.close()

const riderSocket = (await connect(rider1.token)).socket
const riderJoin = await emit(riderSocket, 'join_ride', { rideId })
check(
  'the booked rider joins and gets a history list',
  riderJoin.ok === true && Array.isArray(riderJoin.messages)
)

const driverSocket = (await connect(driver.token)).socket
const driverJoin = await emit(driverSocket, 'join_ride', { rideId })
check('the driver joins', driverJoin.ok === true)

// The rider tries to pass themselves off as the driver by adding a senderId
const pending = nextMessage(driverSocket)
const sent = await emit(riderSocket, 'send_message', {
  rideId,
  text: '  Hello from the rider  ',
  senderId: driver.id,
})
const received = await pending
check(
  'a rider message reaches the driver, trimmed, with a sender name',
  sent.ok === true && received?.text === 'Hello from the rider' && Boolean(received?.senderName)
)
check('a spoofed senderId is ignored: the server uses the real sender', received?.senderId === rider1.id)

check(
  'an empty message is rejected',
  (await emit(riderSocket, 'send_message', { rideId, text: '   ' })).ok === false
)
check(
  'a 1001-character message is rejected',
  (await emit(riderSocket, 'send_message', { rideId, text: 'x'.repeat(1001) })).ok === false
)

const burst = await Promise.all(
  Array.from({ length: 12 }, (_, i) => emit(riderSocket, 'send_message', { rideId, text: `spam ${i}` }))
)
check('sending too fast is limited', burst.some((r) => r.error?.includes('slow down')))

const lateDriver = (await connect(driver.token)).socket
const lateJoin = await emit(lateDriver, 'join_ride', { rideId })
check(
  'history is saved: a new connection sees the earlier message',
  lateJoin.ok === true && lateJoin.messages.some((m) => m.text === 'Hello from the rider')
)
lateDriver.close()

const cancelSocket = (await connect(rider1.token)).socket
await emit(cancelSocket, 'join_ride', { rideId })
const cancelled = await call('PUT', `/api/bookings/${bookingId}/cancel`, { token: rider1.token })
const afterCancel = await emit(cancelSocket, 'send_message', { rideId, text: 'Can I still talk?' })
check('a rider who cancels can no longer send', cancelled.status === 200 && afterCancel.ok === false)
check(
  'and cannot join the room again',
  (await emit(cancelSocket, 'join_ride', { rideId })).ok === false
)

riderSocket.close()
driverSocket.close()
cancelSocket.close()
console.log(failed === 0 ? 'ALL PASSED' : `${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)