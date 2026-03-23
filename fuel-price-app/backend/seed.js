import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { initializeSchema } from './database.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, 'data', 'fuel.db')
fs.mkdirSync(path.dirname(dbPath), { recursive: true })

const db = new Database(dbPath)
db.pragma('foreign_keys = ON')

// Ensure schema exists
initializeSchema()

console.log('Seeding FuelFinder Ireland database...')

// Users
const adminHash = bcrypt.hashSync('admin1234', 10)
const userHash = bcrypt.hashSync('user1234', 10)
const forecHash = bcrypt.hashSync('forecourt1234', 10)

const insertUser = db.prepare(`
  INSERT OR IGNORE INTO users (email, password_hash, display_name, role, points, streak_days)
  VALUES (?, ?, ?, ?, ?, ?)
`)

insertUser.run('admin@fuelfinder.ie', adminHash, 'Admin', 'admin', 500, 10)
insertUser.run('dave@example.ie', userHash, 'Dave M', 'user', 240, 4)
insertUser.run('sarah@example.ie', userHash, 'Sarah K', 'user', 185, 2)
insertUser.run('mike@example.ie', userHash, 'Mike T', 'user', 90, 0)
insertUser.run('owner@applegreen.ie', forecHash, 'Applegreen Official', 'forecourt', 0, 0)

const admin = db.prepare("SELECT id FROM users WHERE email = 'admin@fuelfinder.ie'").get()
const dave = db.prepare("SELECT id FROM users WHERE email = 'dave@example.ie'").get()
const sarah = db.prepare("SELECT id FROM users WHERE email = 'sarah@example.ie'").get()
const forecourt = db.prepare("SELECT id FROM users WHERE email = 'owner@applegreen.ie'").get()

// Stations — real Dublin area locations
const insertStation = db.prepare(`
  INSERT OR IGNORE INTO stations (name, brand, address, eircode, lat, lng, owner_user_id, always_open)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`)

const stations = [
  ['Applegreen Rathfarnham', 'Applegreen', 'Butterfield Avenue, Rathfarnham, Dublin 14', 'D14 FY82', 53.2952, -6.2928, forecourt.id, 1],
  ['Circle K Rathmines', 'Circle K', 'Lower Rathmines Road, Rathmines, Dublin 6', 'D06 X924', 53.3274, -6.2632, null, 0],
  ['Maxol Dundrum', 'Maxol', 'Sandyford Road, Dundrum, Dublin 16', 'D16 KH51', 53.2876, -6.2489, null, 0],
  ['Emo Terenure', 'Emo', 'Terenure Road North, Terenure, Dublin 6W', 'D6W V3H2', 53.3153, -6.2894, null, 0],
  ['Inver Tallaght', 'Inver', 'Belgard Road, Tallaght, Dublin 24', 'D24 FW23', 53.2882, -6.3746, null, 1],
  ['Amber Crumlin', 'Amber', 'Crumlin Road, Crumlin, Dublin 12', 'D12 A592', 53.3255, -6.3121, null, 0],
  ['Texaco Ballsbridge', 'Texaco', 'Pembroke Road, Ballsbridge, Dublin 4', 'D04 V2X4', 53.3330, -6.2310, null, 0],
  ['Circle K Clondalkin', 'Circle K', 'New Road, Clondalkin, Dublin 22', 'D22 T622', 53.3213, -6.3968, null, 1],
  ['Maxol Dun Laoghaire', 'Maxol', 'George Street Upper, Dun Laoghaire, Co. Dublin', 'A96 T927', 53.2943, -6.1367, null, 0],
  ['Applegreen Lucan', 'Applegreen', 'Lucan Bypass, Lucan, Co. Dublin', 'K78 X952', 53.3556, -6.4486, null, 1],
]

for (const s of stations) insertStation.run(...s)

const allStations = db.prepare('SELECT * FROM stations').all()
console.log(`Created ${allStations.length} stations`)

// Prices — realistic Irish prices in cent per litre
const insertPrice = db.prepare(`
  INSERT INTO prices (station_id, user_id, fuel_type, price_cpl, source, confirmations, reported_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`)

const now = new Date()
function hoursAgo(h) {
  return new Date(now - h * 3600000).toISOString()
}

const priceData = [
  // Applegreen Rathfarnham (forecourt-owned)
  [allStations[0].id, forecourt.id, 'PETROL', 184.9, 'forecourt', 0, hoursAgo(1)],
  [allStations[0].id, forecourt.id, 'DIESEL', 187.9, 'forecourt', 0, hoursAgo(1)],
  [allStations[0].id, forecourt.id, 'SUPER_UNLEADED', 194.9, 'forecourt', 0, hoursAgo(1)],

  // Circle K Rathmines
  [allStations[1].id, dave.id, 'PETROL', 189.9, 'user', 3, hoursAgo(2)],
  [allStations[1].id, dave.id, 'DIESEL', 192.9, 'user', 2, hoursAgo(2)],

  // Maxol Dundrum
  [allStations[2].id, sarah.id, 'PETROL', 191.9, 'user', 1, hoursAgo(5)],
  [allStations[2].id, sarah.id, 'DIESEL', 194.9, 'user', 0, hoursAgo(5)],
  [allStations[2].id, sarah.id, 'EV_KWH', 42.0, 'user', 0, hoursAgo(5)],

  // Emo Terenure
  [allStations[3].id, dave.id, 'PETROL', 187.9, 'user', 2, hoursAgo(3)],
  [allStations[3].id, dave.id, 'DIESEL', 190.9, 'user', 1, hoursAgo(3)],

  // Inver Tallaght
  [allStations[4].id, sarah.id, 'PETROL', 183.9, 'user', 5, hoursAgo(0.5)],
  [allStations[4].id, sarah.id, 'DIESEL', 186.9, 'user', 4, hoursAgo(0.5)],
  [allStations[4].id, sarah.id, 'PREMIUM_DIESEL', 196.9, 'user', 0, hoursAgo(0.5)],

  // Amber Crumlin
  [allStations[5].id, dave.id, 'PETROL', 186.9, 'user', 2, hoursAgo(4)],
  [allStations[5].id, dave.id, 'DIESEL', 189.9, 'user', 1, hoursAgo(4)],

  // Texaco Ballsbridge
  [allStations[6].id, sarah.id, 'PETROL', 193.9, 'user', 0, hoursAgo(8)],
  [allStations[6].id, sarah.id, 'DIESEL', 196.9, 'user', 0, hoursAgo(8)],

  // Circle K Clondalkin
  [allStations[7].id, dave.id, 'PETROL', 185.9, 'user', 3, hoursAgo(1.5)],
  [allStations[7].id, dave.id, 'DIESEL', 188.9, 'user', 2, hoursAgo(1.5)],
  [allStations[7].id, dave.id, 'EV_KWH', 39.0, 'user', 1, hoursAgo(1.5)],

  // Maxol Dun Laoghaire
  [allStations[8].id, sarah.id, 'PETROL', 192.9, 'user', 1, hoursAgo(6)],
  [allStations[8].id, sarah.id, 'DIESEL', 195.9, 'user', 0, hoursAgo(6)],

  // Applegreen Lucan
  [allStations[9].id, dave.id, 'PETROL', 182.9, 'user', 4, hoursAgo(1)],
  [allStations[9].id, dave.id, 'DIESEL', 185.9, 'user', 3, hoursAgo(1)],
  [allStations[9].id, dave.id, 'SUPER_UNLEADED', 192.9, 'user', 1, hoursAgo(1)],
]

for (const p of priceData) insertPrice.run(...p)
console.log(`Created ${priceData.length} price entries`)

// Active flash deal — Inver Tallaght
const dealEnd = new Date(Date.now() + 90 * 60 * 1000).toISOString() // 90 mins from now
db.prepare(`
  INSERT INTO flash_deals (station_id, user_id, fuel_type, sale_price_cpl, normal_price_cpl, title, starts_at, ends_at)
  VALUES (?, ?, 'DIESEL', 179.9, 186.9, 'Flash Deal – Diesel tonight only!', datetime('now'), ?)
`).run(allStations[4].id, forecourt.id, dealEnd)
console.log('Created 1 active flash deal')

console.log('\nSeed complete! Test credentials:')
console.log('  Admin:     admin@fuelfinder.ie / admin1234')
console.log('  User:      dave@example.ie / user1234')
console.log('  Forecourt: owner@applegreen.ie / forecourt1234')
