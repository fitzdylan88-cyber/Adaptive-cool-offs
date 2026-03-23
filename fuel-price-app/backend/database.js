import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'fuel.db')

// Ensure data directory exists
fs.mkdirSync(path.dirname(dbPath), { recursive: true })

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

export function initializeSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT DEFAULT 'user' CHECK(role IN ('user', 'forecourt', 'admin')),
      points INTEGER DEFAULT 0,
      streak_days INTEGER DEFAULT 0,
      last_submission_date TEXT,
      verified_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand TEXT,
      address TEXT NOT NULL,
      eircode TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      owner_user_id INTEGER REFERENCES users(id),
      always_open INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      station_id INTEGER NOT NULL REFERENCES stations(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      fuel_type TEXT NOT NULL CHECK(fuel_type IN ('PETROL','DIESEL','SUPER_UNLEADED','PREMIUM_DIESEL','EV_KWH')),
      price_cpl REAL NOT NULL,
      source TEXT DEFAULT 'user' CHECK(source IN ('user', 'forecourt')),
      confirmations INTEGER DEFAULT 0,
      reported_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS price_confirmations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      price_id INTEGER NOT NULL REFERENCES prices(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      confirmed_at TEXT DEFAULT (datetime('now')),
      UNIQUE(price_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS flash_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      station_id INTEGER NOT NULL REFERENCES stations(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      fuel_type TEXT NOT NULL,
      sale_price_cpl REAL NOT NULL,
      normal_price_cpl REAL NOT NULL,
      title TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verification_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      station_id INTEGER NOT NULL REFERENCES stations(id),
      business_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      notes TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_prices_station_fuel ON prices(station_id, fuel_type, reported_at DESC);
    CREATE INDEX IF NOT EXISTS idx_stations_location ON stations(lat, lng);
    CREATE INDEX IF NOT EXISTS idx_flash_deals_active ON flash_deals(ends_at, starts_at);
  `)
}

export default db
