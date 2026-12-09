import mongoose from 'mongoose'

const pointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, required: true, trim: true },
  },
  { _id: false }
)

const rideRequestSchema = new mongoose.Schema(
  {
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    origin: { type: pointSchema, required: true },
    destination: { type: pointSchema, required: true },
    departureTime: { type: Date, required: true },
    seatsNeeded: { type: Number, required: true, min: 1, max: 8 },
    maxPricePerSeat: { type: Number, min: 0 },
    status: { type: String, enum: ['open', 'accepted', 'cancelled'], default: 'open' },
    // filled in when a driver accepts
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    acceptedAt: { type: Date },
  },
  { timestamps: true }
)

rideRequestSchema.index({ status: 1, departureTime: 1 })
rideRequestSchema.index({ riderId: 1, createdAt: -1 })

export default mongoose.model('RideRequest', rideRequestSchema)