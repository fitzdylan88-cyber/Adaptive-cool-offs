import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import client from '../api/client.js'
import { useAuth } from '../hooks/useAuth.jsx'

const FUEL_TYPES = [
  { key: 'PETROL', label: 'Petrol (E10)', unit: 'c/L', color: '#22c55e' },
  { key: 'DIESEL', label: 'Diesel (B7)', unit: 'c/L', color: '#3b82f6' },
  { key: 'SUPER_UNLEADED', label: 'Super Unleaded', unit: 'c/L', color: '#a855f7' },
  { key: 'PREMIUM_DIESEL', label: 'Premium Diesel', unit: 'c/L', color: '#f59e0b' },
  { key: 'EV_KWH', label: 'EV Charging', unit: 'p/kWh', color: '#06b6d4' },
]

export default function SubmitPriceScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user } = useAuth()

  const presetStation = params.get('station')
  const presetFuel = params.get('fuel') || 'PETROL'

  const [stationId, setStationId] = useState(presetStation || '')
  const [fuelType, setFuelType] = useState(presetFuel)
  const [price, setPrice] = useState('')
  const [stationSearch, setStationSearch] = useState('')
  const [showStationSearch, setShowStationSearch] = useState(!presetStation)

  // Fetch preset station info
  const { data: presetStationData } = useQuery({
    queryKey: ['station', presetStation],
    queryFn: () => client.get(`/stations/${presetStation}`),
    enabled: !!presetStation,
  })

  // Search stations
  const { data: searchResults = [] } = useQuery({
    queryKey: ['station-search', stationSearch],
    queryFn: () => client.get(`/stations/nearby?lat=53.3498&lng=-6.2603&fuel=PETROL&radius=50`),
    enabled: stationSearch.length === 0,
  })

  const mutation = useMutation({
    mutationFn: (data) => client.post('/prices', data),
    onSuccess: (data) => {
      alert(`Price submitted! You earned ${data.points_awarded} points.`)
      navigate(stationId ? `/station/${stationId}` : '/')
    },
    onError: (err) => alert(err.error || 'Failed to submit price'),
  })

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 px-6 text-center">
        <div className="text-5xl mb-4">⛽</div>
        <h2 className="text-xl font-bold text-white mb-2">Sign in to report prices</h2>
        <p className="text-slate-400 text-sm mb-6">Earn points and badges for every price you report</p>
        <button onClick={() => navigate('/auth')}
                className="w-full max-w-xs py-4 rounded-2xl bg-orange-500 text-white font-bold text-base">
          Sign In / Register
        </button>
      </div>
    )
  }

  const selectedFuel = FUEL_TYPES.find(f => f.key === fuelType)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!stationId) return alert('Please select a station')
    const p = parseFloat(price)
    if (!p || p < 50 || p > 500) return alert('Please enter a valid price (50–500¢)')
    mutation.mutate({ station_id: parseInt(stationId), fuel_type: fuelType, price_cpl: p })
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)}
                className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="text-lg font-bold text-white">Report a Price</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
        {/* Station selector */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Station</label>
          {presetStationData && !showStationSearch ? (
            <div className="mt-2 card p-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">{presetStationData.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">{presetStationData.address}</div>
              </div>
              <button type="button" onClick={() => { setShowStationSearch(true); setStationId('') }}
                      className="text-xs text-orange-400 underline">Change</button>
            </div>
          ) : (
            <div className="mt-2">
              <div className="card flex items-center gap-2 px-3 h-12">
                <svg className="text-slate-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  value={stationSearch}
                  onChange={e => setStationSearch(e.target.value)}
                  placeholder="Search stations…"
                  className="flex-1 bg-transparent text-white placeholder-slate-500 text-sm outline-none"
                />
              </div>
              <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                {searchResults.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setStationId(s.id.toString()); setShowStationSearch(false) }}
                    className="w-full text-left card p-3 flex items-center gap-2"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{s.name}</div>
                      <div className="text-xs text-slate-500">{s.address}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Fuel type */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fuel Type</label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {FUEL_TYPES.map(f => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFuelType(f.key)}
                className="py-3 px-3 rounded-xl text-left transition-all border"
                style={fuelType === f.key
                  ? { background: f.color + '20', borderColor: f.color, color: f.color }
                  : { background: 'rgba(15,23,42,1)', borderColor: '#1e3a5f', color: '#64748b' }
                }
              >
                <div className="text-sm font-bold">{f.label}</div>
                <div className="text-[11px] opacity-70">{f.unit}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Price input */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Price ({selectedFuel?.unit})
          </label>
          <div className="mt-2 card flex items-center gap-3 px-4 h-16">
            <input
              type="number"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="e.g. 184.9"
              step="0.1"
              min="50"
              max="500"
              className="flex-1 bg-transparent text-2xl font-black text-white placeholder-slate-700 outline-none"
              inputMode="decimal"
            />
            <span className="text-xl font-bold" style={{ color: selectedFuel?.color }}>
              {selectedFuel?.unit === 'p/kWh' ? 'p/kWh' : '¢/L'}
            </span>
          </div>
          {price && (
            <div className="mt-1.5 text-xs text-slate-500 px-1">
              = €{(parseFloat(price) / 100).toFixed(3)} per litre
            </div>
          )}
        </div>

        {/* Points preview */}
        <div className="card p-3 flex items-center gap-3">
          <div className="text-2xl">🏆</div>
          <div>
            <div className="text-sm font-semibold text-white">Earn up to 15 points</div>
            <div className="text-xs text-slate-400">+15 if first report · +10 otherwise · extra if your streak continues</div>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full py-4 rounded-2xl bg-orange-500 text-white font-bold text-base flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {mutation.isPending ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
          ) : 'Submit Price'}
        </button>
      </form>
    </div>
  )
}
