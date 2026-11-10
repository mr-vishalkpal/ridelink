import { Router } from 'express'
import Booking from '../models/Booking.js'
import Ride from '../models/Ride.js'
import { requireAuth } from '../middleware/auth.js'
import { requireRole } from '../middleware/requireRole.js'
import { validate } from '../middleware/validate.js'
import { createBookingSchema, objectId } from '../validators/booking.js'
import Review from '../models/Review.js'

const router = Router()
const ACTIVE = ['pending', 'confirmed']

router.post(
  '/',
  requireAuth,
  requireRole('rider', 'both'),
  validate(createBookingSchema),
  async (req, res) => {
    const { rideId, seats } = req.body

    try {
      // Friendly message for the common case; the unique index is the real safety net
      const existing = await Booking.findOne({
        rideId,
        riderId: req.userId,
        status: { $in: ACTIVE },
      })
      if (existing) {
        return res.status(409).json({ error: 'You have already booked this ride' })
      }

      // Atomic: check availability AND take the seats in one database operation
      const ride = await Ride.findOneAndUpdate(
        {
          _id: rideId,
          status: 'active',
          driverId: { $ne: req.userId },
          departureTime: { $gt: new Date() },
          seatsAvailable: { $gte: seats },
        },
        { $inc: { seatsAvailable: -seats } },
        { new: true }
      )

      if (!ride) {
        return res
          .status(409)
          .json({ error: 'This ride is no longer available for that many seats' })
      }

      try {
        const booking = await Booking.create({
          rideId: ride._id,
          riderId: req.userId,
          seatsBooked: seats,
          status: 'confirmed',
          fareCharged: ride.pricePerSeat * seats, // price comes from the database, never the client
        })
        return res.status(201).json(booking)
      } catch (err) {
        // Seats were taken but the booking failed: give them back
        await Ride.updateOne({ _id: ride._id }, { $inc: { seatsAvailable: seats } })
        if (err.code === 11000) {
          return res.status(409).json({ error: 'You have already booked this ride' })
        }
        throw err
      }
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not create booking' })
    }
  }
)

router.get('/me', requireAuth, async (req, res) => {
  try {
    const bookings = await Booking.find({ riderId: req.userId })
      .sort({ createdAt: -1 })
      .populate({
        path: 'rideId',
        select: 'origin destination departureTime pricePerSeat status driverId',
        populate: { path: 'driverId', select: 'name avgRating ratingCount' },
      })
      .lean()

    // Which of these bookings has this user already reviewed?
    const reviews = await Review.find({
      reviewerId: req.userId,
      bookingId: { $in: bookings.map((b) => b._id) },
    })
      .select('bookingId')
      .lean()
    const reviewedIds = new Set(reviews.map((r) => String(r.bookingId)))

    const result = bookings.map(({ rideId, ...booking }) => {
      const reviewed = reviewedIds.has(String(booking._id))
      if (!rideId) return { ...booking, reviewed, ride: null }
      const { driverId, ...ride } = rideId
      return { ...booking, reviewed, ride: { ...ride, driver: driverId } }
    })

    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not fetch bookings' })
  }
})

router.put('/:id/cancel', requireAuth, async (req, res) => {
  const id = objectId.safeParse(req.params.id)
  if (!id.success) {
    return res.status(400).json({ error: 'Invalid booking id' })
  }

  try {
    // Ownership is part of the query: someone else's booking looks like a missing one
    const booking = await Booking.findOne({ _id: id.data, riderId: req.userId })
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' })
    }
    if (!ACTIVE.includes(booking.status)) {
      return res.status(409).json({ error: 'This booking cannot be cancelled' })
    }

    const ride = await Ride.findById(booking.rideId)
    if (ride && ride.departureTime <= new Date()) {
      return res.status(409).json({ error: 'This ride has already departed' })
    }

    // Atomic status change: only one concurrent cancel can win, so seats come back once
    const cancelled = await Booking.findOneAndUpdate(
      { _id: booking._id, status: { $in: ACTIVE } },
      { status: 'cancelled' },
      { new: true }
    )
    if (!cancelled) {
      return res.status(409).json({ error: 'This booking cannot be cancelled' })
    }

    await Ride.updateOne(
      { _id: booking.rideId },
      { $inc: { seatsAvailable: booking.seatsBooked } }
    )

    res.json(cancelled)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not cancel booking' })
  }
})

export default router