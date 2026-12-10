import { Router } from 'express'
import Booking from '../models/Booking.js'
import Ride from '../models/Ride.js'
import { requireAuth } from '../middleware/auth.js'
import { requireRole } from '../middleware/requireRole.js'
import { validate, validateQuery } from '../middleware/validate.js'
import { createRideSchema, searchRidesSchema } from '../validators/ride.js'
import { objectId } from '../validators/booking.js'
import { boundingBox, haversineKm } from '../utils/geo.js'
import { notifyMany } from '../utils/notify.js'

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

// Must stay above any '/:id' route, or Express would treat "search" as an id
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
          timeDiffMinutes: Math.round(
            Math.abs(ride.departureTime.getTime() - time.getTime()) / 60000
          ),
        }
      })
      .sort((a, b) => totalKm(a) - totalKm(b) || a.timeDiffMinutes - b.timeDiffMinutes)

    res.json(results)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not search rides' })
  }
})

router.get('/mine', requireAuth, requireRole('driver', 'both'), async (req, res) => {
  try {
    const rides = await Ride.find({ driverId: req.userId })
      .sort({ departureTime: -1 })
      .limit(100)
      .lean()
    res.json(rides)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not fetch your rides' })
  }
})

router.put('/:id/complete', requireAuth, requireRole('driver', 'both'), async (req, res) => {
  const id = objectId.safeParse(req.params.id)
  if (!id.success) {
    return res.status(400).json({ error: 'Invalid ride id' })
  }

  try {
    // Ownership, status and "already departed" are all part of the query
    const ride = await Ride.findOneAndUpdate(
      {
        _id: id.data,
        driverId: req.userId,
        status: 'active',
        departureTime: { $lte: new Date() },
      },
      { status: 'completed' },
      { new: true }
    )

    if (!ride) {
      // Work out why, so the message is useful
      const existing = await Ride.findOne({ _id: id.data, driverId: req.userId })
      if (!existing) return res.status(404).json({ error: 'Ride not found' })
      if (existing.status !== 'active') {
        return res.status(409).json({ error: 'This ride is already completed or cancelled' })
      }
      return res.status(409).json({ error: 'You can only complete a ride after it departs' })
    }

    // Mark the confirmed bookings completed, and ask each rider to leave a review
    const confirmed = await Booking.find({ rideId: ride._id, status: 'confirmed' })
      .select('_id riderId')
      .lean()

    if (confirmed.length > 0) {
      await Booking.updateMany(
        { _id: { $in: confirmed.map((b) => b._id) }, status: 'confirmed' },
        { status: 'completed' }
      )
      await notifyMany(
        confirmed.map((b) => b.riderId),
        {
          type: 'ride_completed',
          title: 'Ride completed',
          body: `Your ride from ${ride.origin.address} to ${ride.destination.address} is complete. How was it? Rate your driver.`,
          link: '/bookings',
        }
      )
    }

    res.json(ride)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not complete ride' })
  }
})

export default router