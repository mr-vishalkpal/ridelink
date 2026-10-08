import {Router} from 'express'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'

const router = Router()

router.post('/register', async (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body

        if(!name || !email || !password || !phone || !role) {
            return res.status(400).json({ error: 'All friends are required' })
        }

        const existingUser = await User.findOne({email})
        if (existingUser) {
            return res.status(409).json({ error: 'Email already registered' })
        }

        const passwordHash = await bcrypt.hash(password, 10)

        const user = await User.create({
            name,
            email, passwordHash,
            phoneEncrypted: phone,
            role,
        })
        
        res.status(201).json({
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
        })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Registration failed' })
    }
})

export default router