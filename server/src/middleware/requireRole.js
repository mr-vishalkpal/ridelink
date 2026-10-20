import User from '../models/User.js'

export function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.userId)

      if (!user) {
        return res.status(401).json({ error: 'Authentication required' })
      }

      if (!roles.includes(user.role)) {
        return res.status(403).json({ error: 'You do not have permission to do this' })
      }

      req.user = user
      next()
    } catch (err) {
      console.error(err)
      res.status(500).json({ error: 'Authorization check failed' })
    }
  }
}