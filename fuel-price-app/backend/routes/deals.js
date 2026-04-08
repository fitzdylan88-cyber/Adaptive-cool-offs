import { Router } from 'express'
import db from '../database.js'
import { boundingBox, distanceKm } from '../utils/geo.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const DURATIONS = {
  '1h': 60,
  '2h': 120,
  '4h': 240,
  tonight: null, // calculated to midnight
}

// GET /deals/nearby?lat=&lng=
router.get('/nearby', (req, res) => {
  const lat = parseFloat(req.query.lat)
  const lng = parseFloat(req.query.lng)
  const radius = Math.min(parseFloat(req.query.radius) || 10, 50)

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng are required' })
  }

  const box = boundingBox(lat, lng, radius)

  const deals = db.prepare(`
    SELECT fd.*, s.name as station_name, s.brand, s.address, s.lat, s.lng, s.always_open
    FROM flash_deals fd
    JOIN stations s ON s.id = fd.station_id
    WHERE fd.starts_at <= datetime('now')
      AND fd.ends_at >= datetime('now')
      AND s.lat BETWEEN ? AND ?
      AND s.lng BETWEEN ? AND ?
    ORDER BY (fd.normal_price_cpl - fd.sale_price_cpl) DESC
  `).all(box.minLat, box.maxLat, box.minLng, box.maxLng)

  const result = deals.map(d => ({
    ...d,
    distance_km: distanceKm(lat, lng, d.lat, d.lng),
    saving_cpl: d.normal_price_cpl - d.sale_price_cpl,
    time_remaining_ms: new Date(d.ends_at).getTime() - Date.now(),
  }))

  res.json(result)
})

// POST /deals — forecourt creates a flash deal
router.post('/', requireAuth, (req, res) => {
  if (req.user.role !== 'forecourt' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only verified forecourts can post flash deals' })
  }

  const { station_id, fuel_type, sale_price_cpl, normal_price_cpl, title, duration } = req.body

  if (!station_id || !fuel_type || !sale_price_cpl || !normal_price_cpl || !title || !duration) {
    return res.status(400).json({ error: 'All fields are required' })
  }

  const station = db.prepare('SELECT * FROM stations WHERE id = ?').get(station_id)
  if (!station) return res.status(404).json({ error: 'Station not found' })
  if (station.owner_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only post deals for your own station' })
  }
  if (sale_price_cpl >= normal_price_cpl) {
    return res.status(400).json({ error: 'Sale price must be lower than normal price' })
  }

  const starts_at = new Date().toISOString()
  let ends_at

  if (duration === 'tonight') {
    const midnight = new Date()
    midnight.setHours(23, 59, 59, 0)
    ends_at = midnight.toISOString()
  } else if (DURATIONS[duration] !== undefined) {
    ends_at = new Date(Date.now() + DURATIONS[duration] * 60 * 1000).toISOString()
  } else {
    return res.status(400).json({ error: 'duration must be 1h, 2h, 4h, or tonight' })
  }

  const result = db.prepare(`
    INSERT INTO flash_deals (station_id, user_id, fuel_type, sale_price_cpl, normal_price_cpl, title, starts_at, ends_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(station_id, req.user.id, fuel_type, sale_price_cpl, normal_price_cpl, title, starts_at, ends_at)

  res.status(201).json(db.prepare('SELECT * FROM flash_deals WHERE id = ?').get(result.lastInsertRowid))
})

export default router
