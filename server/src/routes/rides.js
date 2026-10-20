import { Router } from 'express'
import Ride from '../models/Ride.js'
import { requireAuth } from '../middleware/auth.js'
import { requireRole } from '../middleware/requireRole.js'
import { validate } from '../middleware/validate.js'
import { createRideSchema } from '../validators/ride.js'

const router = Router()

router.post(
  '/',
  requireAuth,
  requireRole('driver', 'both'),
  validate(createRideSchema),
  async (req, res) => {
    try {
      const { origin, destination, departureTime, seatsTotal, pricePerSeat } = req.body

      const ride = await Ride.create({
        driverId: req.userId,
        origin,
        destination,
        departureTime,
        seatsTotal,
        seatsAvailable: seatsTotal,
        pricePerSeat,
      })

      res.status(201).json(ride)
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not create ride' })
    }
  }
)

export default router