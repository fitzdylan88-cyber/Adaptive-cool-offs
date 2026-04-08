import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from '../database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/register', (req, res) => {
  const { email, password, display_name } = req.body
  if (!email || !password || !display_name) {
    return res.status(400).json({ error: 'Email, password, and display name are required' })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' })
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase())
  if (existing) return res.status(409).json({ error: 'Email already registered' })

  const password_hash = bcrypt.hashSync(password, 10)
  const result = db
    .prepare('INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)')
    .run(email.toLowerCase(), password_hash, display_name)

  const user = db.prepare('SELECT id, email, display_name, role, points, streak_days FROM users WHERE id = ?').get(result.lastInsertRowid)
  const token = signToken(user)
  res.status(201).json({ token, user })
})

router.post('/login', (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase())
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const { password_hash, ...safeUser } = user
  const token = signToken(safeUser)
  res.json({ token, user: safeUser })
})

router.get('/me', requireAuth, (req, res) => {
  const user = db
    .prepare('SELECT id, email, display_name, role, points, streak_days, last_submission_date, verified_at, created_at FROM users WHERE id = ?')
    .get(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json(user)
})

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, display_name: user.display_name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  )
}

export default router
