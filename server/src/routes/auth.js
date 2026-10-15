import {Router} from 'express'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import jwt from 'jsonwebtoken'
import { encrypt } from '../utils/crypto.js'

const router = Router()

router.post('/register', async (req, res) => {
    try {
       
        const { name, email, password, phone, role } = req.body

        if(!name || !email || !password || !phone || !role) {
            return res.status(400).json({ error: 'All fields are required' })
        }

        const existingUser = await User.findOne({email})
        if (existingUser) {
            return res.status(409).json({ error: 'Email already registered' })
        }

        const passwordHash = await bcrypt.hash(password, 10)

        const user = await User.create({
            name,
            email, passwordHash,
            phoneEncrypted: encrypt(phone),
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

router.post('/login', async (req, res) => {
    try {
        
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' })
        }

        const user = await User.findOne({ email: email.toLowerCase()}).select('+passwordHash')

        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' })
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash)

        if(!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' })
        } 

        const token = jwt.sign(
            { userId: user.id},
            process.env.JWT_ACCESS_SECRET,
            { expiresIn: '15m' }
        )

        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Login failed' })
    }
})

export default router