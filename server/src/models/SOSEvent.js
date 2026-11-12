import mongoose from 'mongoose'

const trailPointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
)

const sosEventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    // Optional: the alert fires immediately, and the first location arrives a moment later
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    trail: { type: [trailPointSchema], default: [] },
    status: {
      type: String,
      enum: ['active', 'resolved'],
      default: 'active',
    },
    resolvedAt: { type: Date },
  },
  { timestamps: { createdAt: 'triggeredAt', updatedAt: true } }
)

sosEventSchema.index({ status: 1, triggeredAt: -1 })
sosEventSchema.index({ userId: 1, triggeredAt: -1 })

// One active alert per person per ride, enforced by the database even if two presses arrive together
sosEventSchema.index(
  { userId: 1, rideId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
)

export default mongoose.model('SOSEvent', sosEventSchema)