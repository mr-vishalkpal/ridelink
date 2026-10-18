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
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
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

// Fast lookup: "which SOS events are active right now?"
sosEventSchema.index({ status: 1, triggeredAt: -1 })

// Fast lookup: "this user's SOS history"
sosEventSchema.index({ userId: 1, triggeredAt: -1 })

export default mongoose.model('SOSEvent', sosEventSchema)
