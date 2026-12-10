import rateLimit from 'express-rate-limit'

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // 10 attempts per IP per window
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
})

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5, // 5 signups per IP per hour
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many accounts created. Please try again later.' },
})

// These two run after requireAuth, so they count per logged-in user:
// someone behind a shared IP cannot use up another person's allowance in an emergency
const byUser = (req) => String(req.userId)

export const sosTriggerLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  keyGenerator: byUser,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many alerts. Call 112 for emergency help.' },
})

export const sosLocationLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  keyGenerator: byUser,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many location updates.' },
})

// The public tracking page has no login, so it counts per IP
export const sosTrackLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' },
})

export const requestCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.userId),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many ride requests. Please try again later.' },
})

export const notificationsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  keyGenerator: (req) => String(req.userId),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
})