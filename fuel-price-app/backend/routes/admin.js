import { Router } from 'express'
import db from '../database.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

// POST /verification/claim — request forecourt verification
router.post('/verification/claim', requireAuth, (req, res) => {
  const { station_id, business_name, contact_email, notes } = req.body
  if (!station_id || !business_name || !contact_email) {
    return res.status(400).json({ error: 'station_id, business_name, and contact_email are required' })
  }

  const existing = db
    .prepare("SELECT id FROM verification_claims WHERE user_id = ? AND station_id = ? AND status = 'pending'")
    .get(req.user.id, station_id)
  if (existing) return res.status(409).json({ error: 'You already have a pending claim for this station' })

  const result = db.prepare(`
    INSERT INTO verification_claims (user_id, station_id, business_name, contact_email, notes)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.user.id, station_id, business_name, contact_email, notes || null)

  res.status(201).json({ id: result.lastInsertRowid, status: 'pending' })
})

// GET /admin/claims — list all pending claims
router.get('/admin/claims', requireAuth, requireRole('admin'), (req, res) => {
  const claims = db.prepare(`
    SELECT vc.*, u.email, u.display_name, s.name as station_name, s.address
    FROM verification_claims vc
    JOIN users u ON u.id = vc.user_id
    JOIN stations s ON s.id = vc.station_id
    WHERE vc.status = 'pending'
    ORDER BY vc.created_at ASC
  `).all()
  res.json(claims)
})

// PUT /admin/claims/:id/approve
router.put('/admin/claims/:id/approve', requireAuth, requireRole('admin'), (req, res) => {
  const claim = db.prepare('SELECT * FROM verification_claims WHERE id = ?').get(req.params.id)
  if (!claim) return res.status(404).json({ error: 'Claim not found' })

  db.prepare("UPDATE verification_claims SET status = 'approved' WHERE id = ?").run(claim.id)
  db.prepare("UPDATE users SET role = 'forecourt', verified_at = datetime('now') WHERE id = ?").run(claim.user_id)
  db.prepare('UPDATE stations SET owner_user_id = ? WHERE id = ?').run(claim.user_id, claim.station_id)

  res.json({ success: true })
})

// PUT /admin/claims/:id/reject
router.put('/admin/claims/:id/reject', requireAuth, requireRole('admin'), (req, res) => {
  const claim = db.prepare('SELECT * FROM verification_claims WHERE id = ?').get(req.params.id)
  if (!claim) return res.status(404).json({ error: 'Claim not found' })

  db.prepare("UPDATE verification_claims SET status = 'rejected' WHERE id = ?").run(claim.id)
  res.json({ success: true })
})

export default router
