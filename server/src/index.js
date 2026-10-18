import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'

import { connectDB } from './config/db.js'

const app = express()

app.use(helmet())
app.use(cors())
app.use(express.json())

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
