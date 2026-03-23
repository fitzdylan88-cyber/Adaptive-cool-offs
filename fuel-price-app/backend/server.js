import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { initializeSchema } from './database.js'

import authRoutes from './routes/auth.js'
import stationRoutes from './routes/stations.js'
import priceRoutes from './routes/prices.js'
import dealRoutes from './routes/deals.js'
import gamificationRoutes from './routes/gamification.js'
import adminRoutes from './routes/admin.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:4173'] }))
app.use(express.json())

// Initialize DB on startup
initializeSchema()

// Routes
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/stations', stationRoutes)
app.use('/api/v1/prices', priceRoutes)
app.use('/api/v1/deals', dealRoutes)
app.use('/api/v1', gamificationRoutes)
app.use('/api/v1', adminRoutes)

app.get('/api/v1/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }))

app.listen(PORT, () => {
  console.log(`FuelFinder backend running on http://localhost:${PORT}`)
})
