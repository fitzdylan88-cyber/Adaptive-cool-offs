import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import db from '../database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const submitLimiter = rateLimit({
  windowMs: 30 * 60 * 1000, // 30 minutes
  max: 20,
  message: { error: 'Too many price submissions. Please wait 30 minutes.' },
  keyGenerator: req => `${req.user?.id}-submit`,
  skip: req => !req.user,
})

const FUEL_TYPES = ['PETROL', 'DIESEL', 'SUPER_UNLEADED', 'PREMIUM_DIESEL', 'EV_KWH']
const POINTS = { first_report: 15, submit: 10, confirm_given: 2, confirm_received: 3, streak: 5 }

// POST /prices — submit a new price
router.post('/', requireAuth, submitLimiter, (req, res) => {
  const { station_id, fuel_type, price_cpl } = req.body

  if (!station_id || !fuel_type || !price_cpl) {
    return res.status(400).json({ error: 'station_id, fuel_type, and price_cpl are required' })
  }
  if (!FUEL_TYPES.includes(fuel_type)) {
    return res.status(400).json({ error: `fuel_type must be one of: ${FUEL_TYPES.join(', ')}` })
  }
  if (price_cpl < 50 || price_cpl > 500) {
    return res.status(400).json({ error: 'Price must be between 50 and 500 cent per litre' })
  }

  const station = db.prepare('SELECT * FROM stations WHERE id = ?').get(station_id)
  if (!station) return res.status(404).json({ error: 'Station not found' })

  // Determine source: forecourt if they own this station
  const source =
    req.user.role === 'forecourt' && station.owner_user_id === req.user.id ? 'forecourt' : 'user'

  // Check if this is the first ever report for this station+fuel
  const existingCount = db
    .prepare('SELECT COUNT(*) as cnt FROM prices WHERE station_id = ? AND fuel_type = ?')
    .get(station_id, fuel_type).cnt

  const result = db
    .prepare('INSERT INTO prices (station_id, user_id, fuel_type, price_cpl, source) VALUES (?, ?, ?, ?, ?)')
    .run(station_id, req.user.id, fuel_type, price_cpl, source)

  // Award points + update streak
  let pointsAwarded = existingCount === 0 ? POINTS.first_report : POINTS.submit
  pointsAwarded += updateStreak(req.user.id)

  db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(pointsAwarded, req.user.id)

  const price = db.prepare('SELECT * FROM prices WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json({ price, points_awarded: pointsAwarded })
})

// POST /prices/:id/confirm — crowd-confirm a price
router.post('/:id/confirm', requireAuth, (req, res) => {
  const price = db.prepare('SELECT * FROM prices WHERE id = ?').get(req.params.id)
  if (!price) return res.status(404).json({ error: 'Price not found' })
  if (price.user_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot confirm your own price report' })
  }

  try {
    db.prepare('INSERT INTO price_confirmations (price_id, user_id) VALUES (?, ?)').run(price.id, req.user.id)
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'You already confirmed this price' })
    }
    throw err
  }

  db.prepare('UPDATE prices SET confirmations = confirmations + 1 WHERE id = ?').run(price.id)

  // Award points to confirmer and original reporter
  db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(POINTS.confirm_given, req.user.id)
  db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(POINTS.confirm_received, price.user_id)

  const updated = db.prepare('SELECT confirmations FROM prices WHERE id = ?').get(price.id)
  res.json({ confirmations: updated.confirmations })
})

function updateStreak(userId) {
  const user = db.prepare('SELECT streak_days, last_submission_date FROM users WHERE id = ?').get(userId)
  const today = new Date().toISOString().slice(0, 10)
  const last = user.last_submission_date

  let newStreak = user.streak_days
  let bonus = 0

  if (last === today) {
    // Already submitted today, no streak change
  } else if (last === yesterday()) {
    newStreak += 1
    bonus = POINTS.streak
  } else {
    newStreak = 1
    bonus = newStreak >= 7 ? POINTS.streak : 0
  }

  db.prepare('UPDATE users SET streak_days = ?, last_submission_date = ? WHERE id = ?').run(newStreak, today, userId)
  return bonus
}

function yesterday() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}

export default router
