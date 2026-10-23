import { Router } from 'express'
import Ride from '../models/Ride.js'
import { requireAuth } from '../middleware/auth.js'
import { requireRole } from '../middleware/requireRole.js'
import { validate, validateQuery } from '../middleware/validate.js'
import { createRideSchema, searchRidesSchema } from '../validators/ride.js'
import { boundingBox, haversineKm } from '../utils/geo.js'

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

// Must stay above any future '/:id' route, or Express would treat "search" as an id
router.get('/search', requireAuth, validateQuery(searchRidesSchema), async (req, res) => {
  try {
    const { fromLat, fromLng, toLat, toLng, time, seats, radiusKm, windowMinutes } =
      req.validatedQuery

    const windowMs = windowMinutes * 60 * 1000
    const earliest = Math.max(time.getTime() - windowMs, Date.now()) // never show departed rides
    const latest = time.getTime() + windowMs

    const from = boundingBox(fromLat, fromLng, radiusKm)
    const to = boundingBox(toLat, toLng, radiusKm)

    const candidates = await Ride.find({
      status: 'active',
      seatsAvailable: { $gte: seats },
      driverId: { $ne: req.userId }, // don't show people their own rides
      departureTime: { $gte: new Date(earliest), $lte: new Date(latest) },
      'origin.lat': { $gte: from.minLat, $lte: from.maxLat },
      'origin.lng': { $gte: from.minLng, $lte: from.maxLng },
      'destination.lat': { $gte: to.minLat, $lte: to.maxLat },
      'destination.lng': { $gte: to.minLng, $lte: to.maxLng },
    })
      .populate('driverId', 'name avgRating ratingCount isSelfieVerified')
      .limit(100)
      .lean()

    const totalKm = (r) => r.originDistanceKm + r.destinationDistanceKm

    const results = candidates
      .map((ride) => ({
        ride,
        originKm: haversineKm(fromLat, fromLng, ride.origin.lat, ride.origin.lng),
        destKm: haversineKm(toLat, toLng, ride.destination.lat, ride.destination.lng),
      }))
      .filter((r) => r.originKm <= radiusKm && r.destKm <= radiusKm)
      .map(({ ride, originKm, destKm }) => {
        const { driverId, ...rest } = ride
        return {
          ...rest,
          driver: driverId,
          originDistanceKm: Number(originKm.toFixed(2)),
          destinationDistanceKm: Number(destKm.toFixed(2)),
          timeDiffMinutes: Math.round(Math.abs(ride.departureTime.getTime() - time.getTime()) / 60000),
        }
      })
      .sort((a, b) => totalKm(a) - totalKm(b) || a.timeDiffMinutes - b.timeDiffMinutes)

    res.json(results)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not search rides' })
  }
})

export default router