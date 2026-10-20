import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'
import cookieParser from 'cookie-parser'
import ridesRouter from './routes/rides.js'

import { connectDB } from './config/db.js'

const app = express()

app.use('/api/rides', ridesRouter)

app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())
app.use(cookieParser())

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use('/api/auth', authRouter)

app.use('/api/users', usersRouter)

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)

  connectDB().catch((err) => {
    console.error('DB connection failed:', err)
  })
})
