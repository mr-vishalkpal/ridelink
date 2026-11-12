import { z } from 'zod'
import { objectId } from './booking.js'

const lat = z.number().min(-90).max(90)
const lng = z.number().min(-180).max(180)

// Coordinates are optional on trigger: the alert must never fail because GPS is slow
export const triggerSosSchema = z
  .object({ rideId: objectId, lat: lat.optional(), lng: lng.optional() })
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), 'Send both lat and lng, or neither')

export const locationSchema = z.object({ lat, lng })