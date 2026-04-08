import { Router } from 'express'
import db from '../database.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const BADGES = [
  { id: 'early_bird', name: 'Early Bird', icon: '🐦', description: 'First to report a price at a station' },
  { id: 'fuel_scout', name: 'Fuel Scout', icon: '🔍', description: 'Submitted 50 price reports' },
  { id: 'trusted_source', name: 'Trusted Source', icon: '✅', description: 'Received 100 confirmations' },
  { id: 'on_fire', name: 'On Fire', icon: '🔥', description: '7-day submission streak' },
  { id: 'flash_spotter', name: 'Flash Spotter', icon: '⚡', description: 'Reported a price during a flash deal' },
  { id: 'century', name: 'Century', icon: '💯', description: 'Submitted 100 price reports' },
]

// GET /leaderboard?period=week|alltime
router.get('/leaderboard', (req, res) => {
  const period = req.query.period || 'week'

  let users
  if (period === 'week') {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    users = db.prepare(`
      SELECT u.id, u.display_name, u.streak_days,
        COUNT(p.id) as weekly_reports,
        COALESCE(SUM(p.confirmations), 0) as weekly_confirmations,
        (COUNT(p.id) * 10 + COALESCE(SUM(p.confirmations), 0) * 3) as weekly_points
      FROM users u
      LEFT JOIN prices p ON p.user_id = u.id AND p.reported_at >= ?
      GROUP BY u.id
      ORDER BY weekly_points DESC
      LIMIT 50
    `).all(weekAgo)
  } else {
    users = db.prepare(`
      SELECT id, display_name, points, streak_days,
        (SELECT COUNT(*) FROM prices WHERE user_id = users.id) as total_reports
      FROM users
      ORDER BY points DESC
      LIMIT 50
    `).all()
  }

  res.json(users.map((u, i) => ({ ...u, rank: i + 1 })))
})

// GET /users/me/stats
router.get('/users/me/stats', requireAuth, (req, res) => {
  const user = db.prepare(`
    SELECT id, display_name, points, streak_days, last_submission_date, created_at
    FROM users WHERE id = ?
  `).get(req.user.id)

  if (!user) return res.status(404).json({ error: 'User not found' })

  const reportCount = db
    .prepare('SELECT COUNT(*) as cnt FROM prices WHERE user_id = ?')
    .get(req.user.id).cnt

  const totalConfirmations = db
    .prepare('SELECT COALESCE(SUM(confirmations), 0) as total FROM prices WHERE user_id = ?')
    .get(req.user.id).total

  const recentReports = db.prepare(`
    SELECT p.*, s.name as station_name, s.brand
    FROM prices p JOIN stations s ON s.id = p.station_id
    WHERE p.user_id = ?
    ORDER BY p.reported_at DESC
    LIMIT 5
  `).all(req.user.id)

  // Rank
  const rank = db
    .prepare('SELECT COUNT(*) + 1 as rank FROM users WHERE points > (SELECT points FROM users WHERE id = ?)')
    .get(req.user.id).rank

  // Compute earned badges
  const earnedBadges = computeBadges({ reportCount, totalConfirmations, streak: user.streak_days })

  res.json({ ...user, report_count: reportCount, total_confirmations: totalConfirmations, rank, badges: earnedBadges, recent_reports: recentReports })
})

function computeBadges({ reportCount, totalConfirmations, streak }) {
  const earned = []
  if (reportCount >= 1) earned.push(BADGES.find(b => b.id === 'early_bird'))
  if (reportCount >= 50) earned.push(BADGES.find(b => b.id === 'fuel_scout'))
  if (reportCount >= 100) earned.push(BADGES.find(b => b.id === 'century'))
  if (totalConfirmations >= 100) earned.push(BADGES.find(b => b.id === 'trusted_source'))
  if (streak >= 7) earned.push(BADGES.find(b => b.id === 'on_fire'))
  return earned
}

export { BADGES }
export default router
