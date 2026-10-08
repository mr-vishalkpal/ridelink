import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        passwordHash: {
            type: String,
            required: true,
            select: false,
        },
        phoneEncrypted: {
            type: String,
            required: true,
        },
        role: {
            type: String,
            enum: ['driver', 'rider', 'both'],
            required: true,
        },
        isPhoneVerified: {
            type: Boolean,
            default: false,
        },
        isSelfieVerified: {
            type: Boolean,
            default: false,
        },
        profilePhotoUrl: {
            type: String,
        },
        avgRating: {
            type: Number,
            default: 0,
        },
        ratingCount: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true}
)

export default mongoose.model('User', userSchema)