import { z } from 'zod'
import { objectId } from './booking.js'

export const createReviewSchema = z.object({
  bookingId: objectId,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
})