import { z } from 'zod'

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id')

export const createBookingSchema = z.object({
  rideId: objectId,
  seats: z.number().int().min(1).max(8).default(1),
})