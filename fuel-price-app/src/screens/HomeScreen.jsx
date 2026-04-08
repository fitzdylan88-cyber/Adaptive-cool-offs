import React, { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import MapView from '../components/MapView.jsx'
import StationCard from '../components/StationCard.jsx'
import { useLocation } from '../hooks/useLocation.js'
import client from '../api/client.js'

const FUEL_TABS = [
  { key: 'PETROL', label: 'Petrol', color: '#22c55e' },
  { key: 'DIESEL', label: 'Diesel', color: '#3b82f6' },
  { key: 'SUPER_UNLEADED', label: 'Super', color: '#a855f7' },
  { key: 'PREMIUM_DIESEL', label: 'Premium', color: '#f59e0b' },
  { key: 'EV_KWH', label: 'EV', color: '#06b6d4' },
]

const SHEET_STATES = { peek: 140, half: 0.5, full: 0.85 }

export default function HomeScreen() {
  const navigate = useNavigate()
  const { location, loading: locLoading, refetch: refetchLocation } = useLocation()
  const [selectedFuel, setSelectedFuel] = useState('PETROL')
  const [searchQuery, setSearchQuery] = useState('')
  const [sheetHeight, setSheetHeight] = useState(SHEET_STATES.peek)
  const [searchLocation, setSearchLocation] = useState(null)
  const [searching, setSearching] = useState(false)
  const dragStartY = useRef(null)
  const dragStartH = useRef(null)
  const sheetRef = useRef(null)

  const activeLocation = searchLocation || location

  const { data: stations = [], isLoading } = useQuery({
    queryKey: ['stations-nearby', activeLocation?.lat, activeLocation?.lng, selectedFuel],
    queryFn: () => client.get(`/stations/nearby?lat=${activeLocation.lat}&lng=${activeLocation.lng}&fuel=${selectedFuel}&radius=10`),
    enabled: !!activeLocation,
    refetchInterval: 60_000,
  })

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearching(true)
    try {
      const data = await client.get(`/stations/search?q=${encodeURIComponent(searchQuery)}&fuel=${selectedFuel}`)
      setSearchLocation(data.location)
    } catch {
      alert('Location not found. Try a different search term.')
    } finally {
      setSearching(false)
    }
  }

  const handleStationClick = useCallback((station) => {
    navigate(`/station/${station.id}`)
  }, [navigate])

  // Sheet drag
  const handleDragStart = (e) => {
    dragStartY.current = e.touches?.[0]?.clientY ?? e.clientY
    dragStartH.current = typeof sheetHeight === 'number' ? sheetHeight : window.innerHeight * sheetHeight
  }

  const handleDragMove = (e) => {
    if (dragStartY.current == null) return
    const y = e.touches?.[0]?.clientY ?? e.clientY
    const delta = dragStartY.current - y
    const newH = Math.max(80, Math.min(dragStartH.current + delta, window.innerHeight * 0.88))
    setSheetHeight(newH)
  }

  const handleDragEnd = () => {
    const h = typeof sheetHeight === 'number' ? sheetHeight : window.innerHeight * sheetHeight
    const mid = window.innerHeight * 0.5
    const small = 140
    if (h < 220) setSheetHeight(small)
    else if (h < mid) setSheetHeight(mid)
    else setSheetHeight(window.innerHeight * 0.85)
    dragStartY.current = null
  }

  const resolvedHeight = typeof sheetHeight === 'number' ? sheetHeight : window.innerHeight * sheetHeight
  const navHeight = 64

  return (
    <div className="relative flex-1 overflow-hidden">
      {/* MAP — full screen background */}
      <div className="absolute inset-0">
        <MapView
          stations={stations}
          center={activeLocation}
          selectedFuel={selectedFuel}
          onStationClick={handleStationClick}
          userLocation={location}
        />
      </div>

      {/* TOP OVERLAY — search + fuel tabs */}
      <div className="absolute top-0 left-0 right-0 z-[1001] px-4 pt-4 space-y-2">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="flex-1 flex items-center gap-2 bg-slate-900/95 backdrop-blur rounded-2xl px-4 h-12 shadow-xl border border-slate-700">
            <svg className="text-slate-400 flex-shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by area or Eircode…"
              className="flex-1 bg-transparent text-white placeholder-slate-500 text-sm outline-none"
            />
            {searchQuery && (
              <button type="button" onClick={() => { setSearchQuery(''); setSearchLocation(null) }}
                      className="text-slate-500 hover:text-white">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            )}
          </div>
          <button type="submit" disabled={searching}
                  className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-xl active:scale-95">
            {searching ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            )}
          </button>
        </form>

        {/* Fuel type pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {FUEL_TABS.map(({ key, label, color }) => (
            <button
              key={key}
              onClick={() => setSelectedFuel(key)}
              className="fuel-pill flex-shrink-0"
              style={selectedFuel === key
                ? { background: color + '25', borderColor: color, color }
                : { background: 'rgba(15,23,42,0.9)', borderColor: '#334155', color: '#94a3b8' }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Locate me button */}
      <button
        onClick={refetchLocation}
        className="absolute right-4 z-[1001] w-11 h-11 bg-slate-900/95 backdrop-blur rounded-full flex items-center justify-center shadow-xl border border-slate-700"
        style={{ bottom: navHeight + resolvedHeight + 12 }}
      >
        <svg className="text-orange-400" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
          <path d="M12 2a10 10 0 1 0 10 10"/>
        </svg>
      </button>

      {/* BOTTOM SHEET */}
      <div
        ref={sheetRef}
        className="bottom-sheet"
        style={{ height: resolvedHeight }}
      >
        {/* Drag handle */}
        <div
          className="cursor-grab active:cursor-grabbing"
          onMouseDown={handleDragStart}
          onMouseMove={handleDragMove}
          onMouseUp={handleDragEnd}
          onMouseLeave={handleDragEnd}
          onTouchStart={handleDragStart}
          onTouchMove={handleDragMove}
          onTouchEnd={handleDragEnd}
        >
          <div className="bottom-sheet-handle" />
          <div className="px-4 pb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-white">
              {isLoading ? 'Finding stations…' : `${stations.length} station${stations.length !== 1 ? 's' : ''} nearby`}
            </span>
            {stations.length > 0 && stations[0].price_cpl && (
              <span className="text-xs text-slate-400">
                Cheapest: <span className="font-bold text-green-400">{stations[0].price_cpl.toFixed(1)}¢</span>
              </span>
            )}
          </div>
        </div>

        {/* Station list */}
        <div className="scroll-list px-4 space-y-2 pb-4"
             style={{ height: resolvedHeight - 72, overflowY: 'auto' }}>
          {isLoading && (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-orange-400/30 border-t-orange-400 rounded-full animate-spin"/>
            </div>
          )}
          {!isLoading && stations.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              No stations found in this area.<br/>Be the first to add one!
            </div>
          )}
          {stations.map(station => (
            <StationCard
              key={station.id}
              station={station}
              selectedFuel={selectedFuel}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
