import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import User from './models/User.js'
import Ride from './models/Ride.js'
import Booking from './models/Booking.js'
import Message from './models/Message.js'
import { objectId } from './validators/booking.js'

const joinSchema = z.object({ rideId: objectId })
const sendSchema = z.object({
  rideId: objectId,
  text: z.string().trim().min(1, 'Message cannot be empty').max(1000, 'Message is too long'),
})

const roomName = (rideId) => `ride:${rideId}`

// A user may chat on a ride if they are its driver, or hold a live booking on it
async function canChat(userId, rideId) {
  const ride = await Ride.findById(rideId).select('driverId').lean()
  if (!ride) return false
  if (String(ride.driverId) === String(userId)) return true

  const booking = await Booking.exists({
    rideId,
    riderId: userId,
    status: { $in: ['confirmed', 'completed'] },
  })
  return Boolean(booking)
}

// At most 10 messages per 10 seconds per connection
const WINDOW_MS = 10_000
const MAX_MESSAGES = 10

function tooFast(socket) {
  const now = Date.now()
  const recent = (socket.data.sentAt ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  socket.data.sentAt = recent
  return recent.length > MAX_MESSAGES
}

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true },
  })

  // Runs once per connection: verify the token before accepting the socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error('Authentication required'))

      const { userId } = jwt.verify(token, process.env.JWT_ACCESS_SECRET)
      const user = await User.findById(userId).select('name').lean()
      if (!user) return next(new Error('Authentication required'))

      socket.data.userId = String(user._id)
      socket.data.name = user.name
      next()
    } catch {
      next(new Error('Authentication required'))
    }
  })

  io.on('connection', (socket) => {
    socket.on('join_ride', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {}

      try {
        const parsed = joinSchema.safeParse(payload)
        if (!parsed.success) return reply({ ok: false, error: 'Invalid ride' })
        const { rideId } = parsed.data

        if (!(await canChat(socket.data.userId, rideId))) {
          return reply({ ok: false, error: 'You are not part of this ride' })
        }

        const history = await Message.find({ rideId })
          .sort({ createdAt: -1 })
          .limit(50)
          .populate('senderId', 'name')
          .lean()
        history.reverse()

        socket.join(roomName(rideId))

        reply({
          ok: true,
          messages: history.map((m) => ({
            id: String(m._id),
            rideId: String(m.rideId),
            senderId: String(m.senderId?._id ?? ''),
            senderName: m.senderId?.name ?? 'Unknown',
            text: m.text,
            createdAt: m.createdAt,
          })),
        })
      } catch (err) {
        console.error(err)
        reply({ ok: false, error: 'Could not join the chat' })
      }
    })

    socket.on('send_message', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {}

      try {
        if (tooFast(socket)) return reply({ ok: false, error: 'Please slow down' })

        const parsed = sendSchema.safeParse(payload)
        if (!parsed.success) {
          return reply({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid message' })
        }
        const { rideId, text } = parsed.data

        if (!socket.rooms.has(roomName(rideId))) {
          return reply({ ok: false, error: 'Join the chat first' })
        }

        // Checked on every message, not just at join: a rider who cancels loses access
        if (!(await canChat(socket.data.userId, rideId))) {
          socket.leave(roomName(rideId))
          return reply({ ok: false, error: 'You are not part of this ride' })
        }

        const message = await Message.create({ rideId, senderId: socket.data.userId, text })

        io.to(roomName(rideId)).emit('message', {
          id: String(message._id),
          rideId,
          senderId: socket.data.userId,
          senderName: socket.data.name,
          text: message.text,
          createdAt: message.createdAt,
        })

        reply({ ok: true })
      } catch (err) {
        console.error(err)
        reply({ ok: false, error: 'Could not send the message' })
      }
    })
  })

  return io
}