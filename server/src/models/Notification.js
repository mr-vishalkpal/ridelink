import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['booking_created', 'booking_cancelled', 'request_accepted', 'ride_completed', 'review_received'],
      required: true,
    },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, maxlength: 300 },
    link: { type: String, maxlength: 200 }, // an in-app path, set by the server
    readAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

// A user's list, newest first
notificationSchema.index({ userId: 1, createdAt: -1 })
// Fast unread counts
notificationSchema.index({ userId: 1, readAt: 1 })
// MongoDB deletes each notification 30 days after it was created
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 })

export default mongoose.model('Notification', notificationSchema)