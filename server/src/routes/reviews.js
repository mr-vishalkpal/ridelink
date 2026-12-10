import { Router } from 'express'
import Booking from '../models/Booking.js'
import Review from '../models/Review.js'
import Ride from '../models/Ride.js'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { createReviewSchema } from '../validators/review.js'
import { notify } from '../utils/notify.js'

const router = Router()

router.post('/', requireAuth, validate(createReviewSchema), async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body

    const booking = await Booking.findById(bookingId)
    const ride = booking ? await Ride.findById(booking.rideId) : null
    if (!booking || !ride) {
      return res.status(404).json({ error: 'Booking not found' })
    }

    const isRider = booking.riderId.equals(req.userId)
    const isDriver = ride.driverId.equals(req.userId)
    if (!isRider && !isDriver) {
      // Don't reveal that this booking exists
      return res.status(404).json({ error: 'Booking not found' })
    }

    if (booking.status !== 'completed') {
      return res.status(409).json({ error: 'You can only review after the ride is completed' })
    }

    // The server decides who is being reviewed, never the client
    const revieweeId = isRider ? ride.driverId : booking.riderId

    try {
      await Review.create({ bookingId, reviewerId: req.userId, revieweeId, rating, comment })
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ error: 'You have already reviewed this booking' })
      }
      throw err
    }

    // Recompute the reviewee's average from all their reviews
    const [stats] = await Review.aggregate([
      { $match: { revieweeId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ])
    await User.updateOne(
      { _id: revieweeId },
      { avgRating: Math.round(stats.avg * 100) / 100, ratingCount: stats.count }
    )

    const me = await User.findById(req.userId).select('name').lean()
    await notify(revieweeId, {
      type: 'review_received',
      title: 'New review',
      body: `${String(me?.name || 'Someone').split(' ')[0]} gave you ${rating} star${rating === 1 ? '' : 's'}.`,
      link: '/profile',
    })

    res.status(201).json({ message: 'Review saved' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not save review' })
  }
})

export default router