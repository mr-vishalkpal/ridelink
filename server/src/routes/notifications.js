import { Router } from 'express'
import Notification from '../models/Notification.js'
import { requireAuth } from '../middleware/auth.js'
import { notificationsLimiter } from '../middleware/rateLimit.js'
import { objectId } from '../validators/booking.js'

const router = Router()

// Every route here needs a logged-in user; the limiter then counts per user
router.use(requireAuth, notificationsLimiter)

router.get('/', async (req, res) => {
  try {
    const [unread, items] = await Promise.all([
      Notification.countDocuments({ userId: req.userId, readAt: null }),
      Notification.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(30).lean(),
    ])
    res.set('Cache-Control', 'no-store')
    res.json({ unread, items })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load notifications' })
  }
})

router.get('/unread-count', async (req, res) => {
  try {
    const unread = await Notification.countDocuments({ userId: req.userId, readAt: null })
    res.set('Cache-Control', 'no-store')
    res.json({ unread })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load the unread count' })
  }
})

router.put('/read-all', async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.userId, readAt: null }, { readAt: new Date() })
    res.json({ ok: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not update notifications' })
  }
})

router.put('/:id/read', async (req, res) => {
  const id = objectId.safeParse(req.params.id)
  if (!id.success) {
    return res.status(400).json({ error: 'Invalid notification id' })
  }

  try {
    // Ownership is part of the query: someone else's notification looks like a missing one
    const note = await Notification.findOne({ _id: id.data, userId: req.userId })
    if (!note) {
      return res.status(404).json({ error: 'Notification not found' })
    }
    if (!note.readAt) {
      note.readAt = new Date()
      await note.save()
    }
    res.json({ ok: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not update the notification' })
  }
})

export default router