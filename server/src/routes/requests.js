import { Router } from 'express'
import Booking from '../models/Booking.js'
import Ride from '../models/Ride.js'
import RideRequest from '../models/RideRequest.js'
import { requireAuth } from '../middleware/auth.js'
import { requireRole } from '../middleware/requireRole.js'
import { validate, validateQuery } from '../middleware/validate.js'
import { requestCreateLimiter } from '../middleware/rateLimit.js'
import {
  acceptRequestSchema,
  createRequestSchema,
  searchRequestsSchema,
} from '../validators/request.js'
import { objectId } from '../validators/booking.js'
import { boundingBox, haversineKm } from '../utils/geo.js'
import { notify } from '../utils/notify.js'

const router = Router()
const MAX_OPEN_REQUESTS = 5

// A rider posts "I need a ride"
router.post(
  '/',
  requireAuth,
  requestCreateLimiter,
  requireRole('rider', 'both'),
  validate(createRequestSchema),
  async (req, res) => {
    try {
      const open = await RideRequest.countDocuments({
        riderId: req.userId,
        status: 'open',
        departureTime: { $gt: new Date() },
      })
      if (open >= MAX_OPEN_REQUESTS) {
        return res
          .status(409)
          .json({ error: `You can have at most ${MAX_OPEN_REQUESTS} open requests` })
      }

      const { origin, destination, departureTime, seatsNeeded, maxPricePerSeat } = req.body
      const request = await RideRequest.create({
        riderId: req.userId, // from the verified token, never from the body
        origin,
        destination,
        departureTime,
        seatsNeeded,
        maxPricePerSeat,
      })
      res.status(201).json(request)
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not post the request' })
    }
  }
)

// A driver looks for open requests near their route and time
router.get(
  '/search',
  requireAuth,
  requireRole('driver', 'both'),
  validateQuery(searchRequestsSchema),
  async (req, res) => {
    try {
      const { fromLat, fromLng, toLat, toLng, time, seats, radiusKm, windowMinutes } =
        req.validatedQuery

      const windowMs = windowMinutes * 60 * 1000
      const earliest = Math.max(time.getTime() - windowMs, Date.now())
      const latest = time.getTime() + windowMs
      const from = boundingBox(fromLat, fromLng, radiusKm)
      const to = boundingBox(toLat, toLng, radiusKm)

      const candidates = await RideRequest.find({
        status: 'open',
        riderId: { $ne: req.userId },
        seatsNeeded: { $lte: seats },
        departureTime: { $gte: new Date(earliest), $lte: new Date(latest) },
        'origin.lat': { $gte: from.minLat, $lte: from.maxLat },
        'origin.lng': { $gte: from.minLng, $lte: from.maxLng },
        'destination.lat': { $gte: to.minLat, $lte: to.maxLat },
        'destination.lng': { $gte: to.minLng, $lte: to.maxLng },
      })
        .populate('riderId', 'name avgRating ratingCount')
        .limit(100)
        .lean()

      const results = candidates
        .map((r) => ({
          r,
          originKm: haversineKm(fromLat, fromLng, r.origin.lat, r.origin.lng),
          destKm: haversineKm(toLat, toLng, r.destination.lat, r.destination.lng),
        }))
        .filter((x) => x.originKm <= radiusKm && x.destKm <= radiusKm)
        .map(({ r, originKm, destKm }) => ({
          _id: r._id,
          origin: r.origin,
          destination: r.destination,
          departureTime: r.departureTime,
          seatsNeeded: r.seatsNeeded,
          maxPricePerSeat: r.maxPricePerSeat ?? null,
          // first name and rating only: no email, phone or full name
          rider: {
            name: r.riderId?.name?.split(' ')[0] ?? 'Rider',
            avgRating: r.riderId?.avgRating ?? 0,
            ratingCount: r.riderId?.ratingCount ?? 0,
          },
          originDistanceKm: Number(originKm.toFixed(2)),
          destinationDistanceKm: Number(destKm.toFixed(2)),
          timeDiffMinutes: Math.round(
            Math.abs(new Date(r.departureTime).getTime() - time.getTime()) / 60000
          ),
        }))
        .sort(
          (a, b) =>
            a.originDistanceKm +
              a.destinationDistanceKm -
              (b.originDistanceKm + b.destinationDistanceKm) ||
            a.timeDiffMinutes - b.timeDiffMinutes
        )

      res.json(results)
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not search requests' })
    }
  }
)

// A rider lists their own requests
router.get('/mine', requireAuth, requireRole('rider', 'both'), async (req, res) => {
  try {
    const requests = await RideRequest.find({ riderId: req.userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('driverId', 'name avgRating ratingCount')
      .lean()

    const now = Date.now()
    res.json(
      requests.map(({ driverId, ...r }) => ({
        ...r,
        driver: driverId
          ? { name: driverId.name, avgRating: driverId.avgRating, ratingCount: driverId.ratingCount }
          : null,
        expired: r.status === 'open' && new Date(r.departureTime).getTime() <= now,
      }))
    )
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not fetch your requests' })
  }
})

// A rider withdraws an open request
router.put('/:id/cancel', requireAuth, async (req, res) => {
  const id = objectId.safeParse(req.params.id)
  if (!id.success) {
    return res.status(400).json({ error: 'Invalid request id' })
  }

  try {
    // owner and "still open" are part of the query
    const request = await RideRequest.findOneAndUpdate(
      { _id: id.data, riderId: req.userId, status: 'open' },
      { status: 'cancelled' },
      { new: true }
    )

    if (!request) {
      const existing = await RideRequest.findOne({ _id: id.data, riderId: req.userId })
      if (!existing) return res.status(404).json({ error: 'Request not found' })
      if (existing.status === 'accepted') {
        return res
          .status(409)
          .json({ error: 'A driver has accepted this request. Cancel the booking instead.' })
      }
      return res.status(409).json({ error: 'This request is already cancelled' })
    }

    res.json(request)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not cancel the request' })
  }
})

// A driver accepts a request: claim it, create the ride, book the rider
router.post(
  '/:id/accept',
  requireAuth,
  requireRole('driver', 'both'),
  validate(acceptRequestSchema),
  async (req, res) => {
    const id = objectId.safeParse(req.params.id)
    if (!id.success) {
      return res.status(400).json({ error: 'Invalid request id' })
    }

    const { pricePerSeat, seatsTotal } = req.body

    try {
      // Atomic claim: only one driver can move the request from open to accepted,
      // and only within the rider's maximum price and the driver's seat count
      const request = await RideRequest.findOneAndUpdate(
        {
          _id: id.data,
          status: 'open',
          riderId: { $ne: req.userId },
          departureTime: { $gt: new Date() },
          ...(seatsTotal ? { seatsNeeded: { $lte: seatsTotal } } : {}),
          $or: [{ maxPricePerSeat: null }, { maxPricePerSeat: { $gte: pricePerSeat } }],
        },
        { status: 'accepted', driverId: req.userId, acceptedAt: new Date() },
        { new: true }
      ).lean()

      if (!request) {
        // work out why, so the message is useful
        const existing = await RideRequest.findById(id.data).lean()
        if (!existing) return res.status(404).json({ error: 'Request not found' })
        if (String(existing.riderId) === String(req.userId)) {
          return res.status(403).json({ error: 'You cannot accept your own request' })
        }
        if (existing.status !== 'open') {
          return res.status(409).json({ error: 'This request is no longer open' })
        }
        if (new Date(existing.departureTime) <= new Date()) {
          return res.status(409).json({ error: 'This request has already expired' })
        }
        if (seatsTotal && existing.seatsNeeded > seatsTotal) {
          return res.status(400).json({ error: `The rider needs ${existing.seatsNeeded} seats` })
        }
        return res.status(400).json({ error: "The price is above the rider's maximum" })
      }

      const seats = seatsTotal ?? request.seatsNeeded
      let ride = null

      try {
        ride = await Ride.create({
          driverId: req.userId,
          origin: request.origin,
          destination: request.destination,
          departureTime: request.departureTime,
          seatsTotal: seats,
          seatsAvailable: seats - request.seatsNeeded,
          pricePerSeat: pricePerSeat,
        })

        const booking = await Booking.create({
          rideId: ride._id,
          riderId: request.riderId,
          seatsBooked: request.seatsNeeded,
          status: 'confirmed',
          fareCharged: pricePerSeat * request.seatsNeeded,
        })

        await RideRequest.updateOne(
          { _id: request._id },
          { rideId: ride._id, bookingId: booking._id }
        )

        await notify(request.riderId, {
          type: 'request_accepted',
          title: 'A driver accepted your request',
          body: `${String(req.user.name).split(' ')[0]} will drive you from ${request.origin.address} to ${request.destination.address}. You are booked at ₹${booking.fareCharged}.`,
          link: '/bookings',
        })

        return res.status(201).json({
          requestId: request._id,
          rideId: ride._id,
          bookingId: booking._id,
          fareCharged: booking.fareCharged,
        })
      } catch (err) {
        // undo: remove what was created and re-open the request
        if (ride) {
          await Booking.deleteMany({ rideId: ride._id })
          await Ride.deleteOne({ _id: ride._id })
        }
        await RideRequest.updateOne(
          { _id: request._id },
          { status: 'open', $unset: { driverId: 1, acceptedAt: 1 } }
        )
        throw err
      }
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not accept the request' })
    }
  }
)

export default router