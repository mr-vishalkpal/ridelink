import { Router } from 'express'
import Booking from '../models/Booking.js'
import Ride from '../models/Ride.js'
import SOSEvent from '../models/SOSEvent.js'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  sosLocationLimiter,
  sosTrackLimiter,
  sosTriggerLimiter,
} from '../middleware/rateLimit.js'
import { makeLinkToken, readLinkToken } from '../utils/sosLink.js'
import { locationSchema, triggerSosSchema } from '../validators/sos.js'
import { objectId } from '../validators/booking.js'

const router = Router()
const MAX_TRAIL_POINTS = 500

// You can raise an alert only for a ride you are on: its driver, or a rider with a live booking
async function isOnRide(userId, rideId) {
  const ride = await Ride.findById(rideId).select('driverId').lean()
  if (!ride) return false
  if (String(ride.driverId) === String(userId)) return true
  return Boolean(await Booking.exists({ rideId, riderId: userId, status: 'confirmed' }))
}

async function startOrGetAlert(userId, rideId, coords) {
  try {
    return await SOSEvent.create({ userId, rideId, ...(coords ? { location: coords } : {}) })
  } catch (err) {
    // The unique index allows one active alert per person per ride: return the existing one
    if (err.code === 11000) return SOSEvent.findOne({ userId, rideId, status: 'active' })
    throw err
  }
}

router.post(
  '/trigger',
  requireAuth,
  sosTriggerLimiter,
  validate(triggerSosSchema),
  async (req, res) => {
    try {
      const { rideId, lat, lng } = req.body

      if (!(await isOnRide(req.userId, rideId))) {
        return res.status(404).json({ error: 'Ride not found' })
      }

      const coords = lat === undefined ? null : { lat, lng }
      const alert = await startOrGetAlert(req.userId, rideId, coords)

      res.status(201).json({
        id: alert._id,
        rideId: alert.rideId,
        linkToken: makeLinkToken(alert._id),
      })
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not send the alert' })
    }
  }
)

// Lets the app pick an alert back up after a page refresh
router.get('/active', requireAuth, async (req, res) => {
  try {
    const alert = await SOSEvent.findOne({ userId: req.userId, status: 'active' })
      .sort({ triggeredAt: -1 })
      .select('rideId')
      .lean()

    res.set('Cache-Control', 'no-store')
    res.json(
      alert ? { id: alert._id, rideId: alert.rideId, linkToken: makeLinkToken(alert._id) } : null
    )
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not check for an active alert' })
  }
})

router.put(
  '/:id/location',
  requireAuth,
  sosLocationLimiter,
  validate(locationSchema),
  async (req, res) => {
    const id = objectId.safeParse(req.params.id)
    if (!id.success) {
      return res.status(400).json({ error: 'Invalid alert id' })
    }

    try {
      const { lat, lng } = req.body

      // Owner, and still active, are part of the query. $slice keeps only the newest points
      const result = await SOSEvent.updateOne(
        { _id: id.data, userId: req.userId, status: 'active' },
        { $push: { trail: { $each: [{ lat, lng }], $slice: -MAX_TRAIL_POINTS } } }
      )

      if (result.matchedCount === 0) {
        return res.status(404).json({ error: 'No active alert' })
      }

      res.json({ ok: true })
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Could not update the location' })
    }
  }
)

router.put('/:id/resolve', requireAuth, async (req, res) => {
  const id = objectId.safeParse(req.params.id)
  if (!id.success) {
    return res.status(400).json({ error: 'Invalid alert id' })
  }

  try {
    const alert = await SOSEvent.findOneAndUpdate(
      { _id: id.data, userId: req.userId, status: 'active' },
      { status: 'resolved', resolvedAt: new Date() },
      { new: true }
    )

    if (!alert) {
      return res.status(404).json({ error: 'No active alert' })
    }

    res.json({ id: alert._id, status: alert.status })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not end the alert' })
  }
})

// Public: no login. The signed token is the only credential.
router.get('/track/:token', sosTrackLimiter, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store')

    const notFound = () => res.status(404).json({ error: 'This link is not valid' })

    const id = readLinkToken(req.params.token)
    if (!id) return notFound()

    const alert = await SOSEvent.findById(id)
      .select('userId status location trail triggeredAt')
      .lean()
    if (!alert) return notFound()

    // Once the person marks themselves safe, the link stops revealing anything
    if (alert.status !== 'active') {
      return res.json({ status: 'resolved' })
    }

    const user = await User.findById(alert.userId).select('name').lean()

    const last = alert.trail?.at(-1)
    const hasFirst = alert.location?.lat != null && alert.location?.lng != null
    const latest = last ?? (hasFirst ? { ...alert.location, at: alert.triggeredAt } : null)

    res.json({
      status: 'active',
      name: user?.name?.split(' ')[0] ?? 'Someone',
      location: latest ? { lat: latest.lat, lng: latest.lng } : null,
      updatedAt: latest ? latest.at : null,
      startedAt: alert.triggeredAt,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load this alert' })
  }
})

export default router