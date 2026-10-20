import { z } from 'zod'

const point = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().trim().min(3).max(200),
})

export const createRideSchema = z.object({
  origin: point,
  destination: point,
  departureTime: z.coerce
    .date()
    .refine((d) => d.getTime() > Date.now(), 'Departure time must be in the future'),
  seatsTotal: z.number().int().min(1).max(8),
  pricePerSeat: z.number().min(0).max(5000),
})