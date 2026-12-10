import 'dotenv/config'
import http from 'node:http'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { connectDB } from './config/db.js'
import { initSocket } from './socket.js'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'
import ridesRouter from './routes/rides.js'
import bookingsRouter from './routes/bookings.js'
import reviewsRouter from './routes/reviews.js'
import sosRouter from './routes/sos.js'
import requestsRouter from './routes/requests.js'
import notificationsRouter from './routes/notifications.js'

const app = express()

// Middleware first: these run in order, for every request
app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())
app.use(cookieParser())

// Routes come after the middleware they depend on
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use('/api/auth', authRouter)
app.use('/api/users', usersRouter)
app.use('/api/rides', ridesRouter)
app.use('/api/bookings', bookingsRouter)
app.use('/api/reviews', reviewsRouter)
app.use('/api/sos', sosRouter)
app.use('/api/requests', requestsRouter)
app.use('/api/notifications', notificationsRouter)

const PORT = process.env.PORT || 5000

const server = http.createServer(app)
initSocket(server)

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

connectDB().catch((err) => {
  console.error('DB connection failed:', err)
})