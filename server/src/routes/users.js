import { Router } from 'express'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isPhoneVerified: user.isPhoneVerified,
      isSelfieVerified: user.isSelfieVerified,
      avgRating: user.avgRating,
      ratingCount: user.ratingCount,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not fetch profile' })
  }
})

export default router
