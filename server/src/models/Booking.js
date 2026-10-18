import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seatsBooked: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed'],
      default: 'pending',
    },
    fareCharged: { type: Number, required: true, min: 0 }, // snapshot of price at booking time
  },
  { timestamps: true }
)

// One active booking per rider per ride (cancelled ones don't count)
bookingSchema.index(
  { rideId: 1, riderId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } },
  }
)

// Fast lookup for "my bookings" screens
bookingSchema.index({ riderId: 1, createdAt: -1 })

export default mongoose.model('Booking', bookingSchema)
