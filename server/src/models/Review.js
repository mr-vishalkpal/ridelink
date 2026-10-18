import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    revieweeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
)

// Each person can review a given booking only once
reviewSchema.index({ bookingId: 1, reviewerId: 1 }, { unique: true })

// Fast lookup for "all reviews about this user" (profile page, average rating)
reviewSchema.index({ revieweeId: 1, createdAt: -1 })

export default mongoose.model('Review', reviewSchema)
