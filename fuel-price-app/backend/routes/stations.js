import { Router } from 'express'
import db from '../database.js'
import { boundingBox, distanceKm } from '../utils/geo.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = Router()

// GET /stations/nearby?lat=&lng=&fuel=PETROL&radius=5
router.get('/nearby', (req, res) => {
  const lat = parseFloat(req.query.lat)
  const lng = parseFloat(req.query.lng)
  const fuel = req.query.fuel || 'PETROL'
  const radius = Math.min(parseFloat(req.query.radius) || 5, 50)

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng are required' })
  }

  const box = boundingBox(lat, lng, radius)

  // Get stations in bounding box with their latest price for the requested fuel type
  const stations = db.prepare(`
    SELECT
      s.*,
      p.id as price_id,
      p.price_cpl,
      p.source as price_source,
      p.confirmations,
      p.reported_at,
      u.display_name as reporter_name,
      fd.sale_price_cpl,
      fd.ends_at as deal_ends_at,
      fd.title as deal_title
    FROM stations s
    LEFT JOIN prices p ON p.id = (
      SELECT id FROM prices
      WHERE station_id = s.id AND fuel_type = ?
      ORDER BY reported_at DESC
      LIMIT 1
    )
    LEFT JOIN users u ON u.id = p.user_id
    LEFT JOIN flash_deals fd ON fd.station_id = s.id
      AND fd.fuel_type = ?
      AND fd.starts_at <= datetime('now')
      AND fd.ends_at >= datetime('now')
    WHERE s.lat BETWEEN ? AND ?
      AND s.lng BETWEEN ? AND ?
    ORDER BY p.price_cpl ASC NULLS LAST
  `).all(fuel, fuel, box.minLat, box.maxLat, box.minLng, box.maxLng)

  const result = stations.map(s => ({
    ...s,
    distance_km: distanceKm(lat, lng, s.lat, s.lng),
    has_active_deal: !!s.deal_ends_at,
  }))

  result.sort((a, b) => {
    if (a.price_cpl && b.price_cpl) return a.price_cpl - b.price_cpl
    if (a.price_cpl) return -1
    if (b.price_cpl) return 1
    return a.distance_km - b.distance_km
  })

  res.json(result)
})

// GET /stations/search?q=Dublin&fuel=PETROL
router.get('/search', async (req, res) => {
  const { q, fuel = 'PETROL' } = req.query
  if (!q) return res.status(400).json({ error: 'Search query required' })

  try {
    // Use Nominatim to geocode the query (Eircode or area name)
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q + ', Ireland')}&format=json&limit=1`
    const response = await fetch(url, { headers: { 'User-Agent': 'FuelFinder-Ireland/1.0' } })
    const data = await response.json()

    if (!data.length) return res.status(404).json({ error: 'Location not found' })

    const { lat, lon } = data[0]
    req.query.lat = lat
    req.query.lng = lon
    req.query.fuel = fuel

    // Reuse nearby logic
    const box = boundingBox(parseFloat(lat), parseFloat(lon), 5)
    const stations = db.prepare(`
      SELECT s.*, p.price_cpl, p.source as price_source, p.confirmations, p.reported_at, u.display_name as reporter_name
      FROM stations s
      LEFT JOIN prices p ON p.id = (
        SELECT id FROM prices WHERE station_id = s.id AND fuel_type = ? ORDER BY reported_at DESC LIMIT 1
      )
      LEFT JOIN users u ON u.id = p.user_id
      WHERE s.lat BETWEEN ? AND ? AND s.lng BETWEEN ? AND ?
      ORDER BY p.price_cpl ASC NULLS LAST
    `).all(fuel, box.minLat, box.maxLat, box.minLng, box.maxLng)

    res.json({
      location: { lat: parseFloat(lat), lng: parseFloat(lon), display_name: data[0].display_name },
      stations: stations.map(s => ({
        ...s,
        distance_km: distanceKm(parseFloat(lat), parseFloat(lon), s.lat, s.lng),
      })),
    })
  } catch (err) {
    res.status(500).json({ error: 'Geocoding failed' })
  }
})

// GET /stations/:id — full detail with all fuel types
router.get('/:id', (req, res) => {
  const station = db.prepare('SELECT * FROM stations WHERE id = ?').get(req.params.id)
  if (!station) return res.status(404).json({ error: 'Station not found' })

  // Latest price per fuel type
  const prices = db.prepare(`
    SELECT p.*, u.display_name as reporter_name
    FROM prices p
    JOIN users u ON u.id = p.user_id
    WHERE p.id IN (
      SELECT id FROM prices
      WHERE station_id = ?
      GROUP BY fuel_type
      HAVING id = MAX(id)
    )
    ORDER BY p.fuel_type
  `).all(station.id)

  // Active flash deals
  const deals = db.prepare(`
    SELECT * FROM flash_deals
    WHERE station_id = ? AND starts_at <= datetime('now') AND ends_at >= datetime('now')
    ORDER BY ends_at ASC
  `).all(station.id)

  res.json({ ...station, prices, active_deals: deals })
})

// POST /stations — suggest a new station
router.post('/', requireAuth, (req, res) => {
  const { name, brand, address, eircode, lat, lng, always_open } = req.body
  if (!name || !address || !lat || !lng) {
    return res.status(400).json({ error: 'name, address, lat, and lng are required' })
  }

  const result = db
    .prepare('INSERT INTO stations (name, brand, address, eircode, lat, lng, always_open) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(name, brand || null, address, eircode || null, lat, lng, always_open ? 1 : 0)

  res.status(201).json(db.prepare('SELECT * FROM stations WHERE id = ?').get(result.lastInsertRowid))
})

export default router
