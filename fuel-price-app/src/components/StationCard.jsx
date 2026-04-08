import React from 'react'
import { useNavigate } from 'react-router-dom'
import { FUEL_CONFIG, formatTimeSince } from './FuelPriceGrid.jsx'

const BRAND_COLORS = {
  Applegreen: '#00a651',
  'Circle K': '#e31837',
  Maxol: '#e31837',
  Emo: '#003087',
  Inver: '#ff6600',
  Amber: '#f59e0b',
  Texaco: '#e31837',
}

export default function StationCard({ station, selectedFuel = 'PETROL', userLat, userLng }) {
  const navigate = useNavigate()
  const fuelCfg = FUEL_CONFIG[selectedFuel] || FUEL_CONFIG.PETROL
  const brandColor = BRAND_COLORS[station.brand] || '#64748b'

  const dist = station.distance_km != null
    ? station.distance_km < 1
      ? `${Math.round(station.distance_km * 1000)}m`
      : `${station.distance_km.toFixed(1)}km`
    : null

  const hasDeal = station.has_active_deal

  return (
    <div
      className="card p-3 flex items-center gap-3 active:scale-[0.98] transition-transform cursor-pointer"
      onClick={() => navigate(`/station/${station.id}`)}
    >
      {/* Brand dot */}
      <div className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
           style={{ background: brandColor }}>
        {(station.brand || station.name).slice(0, 2).toUpperCase()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-white truncate">{station.name}</span>
          {hasDeal && <span className="text-[10px] bg-green-500 text-white px-1.5 py-0.5 rounded-full font-bold flex-shrink-0">DEAL</span>}
        </div>
        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
          {dist && <span>{dist}</span>}
          {station.always_open ? (
            <span className="text-green-400">Open 24h</span>
          ) : null}
          {station.price_id && (
            <span>{formatTimeSince(station.reported_at)}</span>
          )}
        </div>
      </div>

      {/* Price */}
      <div className="text-right flex-shrink-0">
        {hasDeal && station.sale_price_cpl ? (
          <div>
            <div className="text-[11px] text-slate-500 line-through">{station.price_cpl?.toFixed(1)}¢</div>
            <div className="text-lg font-black text-green-400">{station.sale_price_cpl.toFixed(1)}¢</div>
          </div>
        ) : station.price_cpl ? (
          <div className="text-lg font-black" style={{ color: fuelCfg.color }}>
            {station.price_cpl.toFixed(1)}<span className="text-xs text-slate-400">¢</span>
          </div>
        ) : (
          <span className="text-xs text-slate-600">No data</span>
        )}
        {station.price_source === 'forecourt' && (
          <div className="text-[10px] text-green-400 mt-0.5">Official</div>
        )}
      </div>

      {/* Chevron */}
      <svg className="text-slate-600 flex-shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </div>
  )
}
