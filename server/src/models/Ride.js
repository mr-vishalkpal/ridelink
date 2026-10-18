import mongoose from 'mongoose'

const pointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, required: true, trim: true },
  },
  { _id: false } // no separate id for each point
)

const rideSchema = new mongoose.Schema(
  {
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    origin: { type: pointSchema, required: true },
    destination: { type: pointSchema, required: true },
    departureTime: { type: Date, required: true },
    seatsTotal: { type: Number, required: true, min: 1 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    pricePerSeat: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
    },
  },
  { timestamps: true }
)

// Speeds up the search-by-route-and-time query we'll build in Week 4-5
rideSchema.index({ 'origin.address': 1, departureTime: 1 })

export default mongoose.model('Ride', rideSchema)
