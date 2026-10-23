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

// URL parameters always arrive as strings, so we coerce them to numbers/dates
export const searchRidesSchema = z.object({
  fromLat: z.coerce.number().min(-90).max(90),
  fromLng: z.coerce.number().min(-180).max(180),
  toLat: z.coerce.number().min(-90).max(90),
  toLng: z.coerce.number().min(-180).max(180),
  time: z.coerce.date(),
  seats: z.coerce.number().int().min(1).max(8).default(1),
  radiusKm: z.coerce.number().min(0.5).max(20).default(3),
  windowMinutes: z.coerce.number().int().min(5).max(240).default(60),
})