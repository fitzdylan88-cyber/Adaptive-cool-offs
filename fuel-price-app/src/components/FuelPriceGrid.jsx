import React from 'react'

const FUEL_CONFIG = {
  PETROL:         { label: 'Petrol',          short: 'E10',  unit: 'c/L', color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
  DIESEL:         { label: 'Diesel',          short: 'B7',   unit: 'c/L', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  SUPER_UNLEADED: { label: 'Super Unleaded',  short: 'E5',   unit: 'c/L', color: '#a855f7', bg: 'rgba(168,85,247,0.12)' },
  PREMIUM_DIESEL: { label: 'Premium Diesel',  short: 'Prem', unit: 'c/L', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  EV_KWH:         { label: 'EV Charging',     short: 'EV',   unit: 'p/kWh', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
}

export function FuelBadge({ fuelType, size = 'md' }) {
  const cfg = FUEL_CONFIG[fuelType] || {}
  const sizes = { sm: 'text-[10px] px-1.5 py-0.5', md: 'text-xs px-2 py-1' }
  return (
    <span className={`rounded-full font-bold ${sizes[size]}`}
          style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.short || fuelType}
    </span>
  )
}

export function formatTimeSince(isoString) {
  if (!isoString) return 'Unknown'
  const mins = Math.floor((Date.now() - new Date(isoString)) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function FuelPriceGrid({ prices = [], activeDeal = null, onConfirm, onReport }) {
  const priceMap = {}
  for (const p of prices) priceMap[p.fuel_type] = p

  return (
    <div className="space-y-2">
      {Object.entries(FUEL_CONFIG).map(([type, cfg]) => {
        const price = priceMap[type]
        const isDealActive = activeDeal?.fuel_type === type

        return (
          <div key={type}
               className="rounded-xl p-3 flex items-center gap-3"
               style={{ background: price ? cfg.bg : 'rgba(255,255,255,0.03)', border: `1px solid ${price ? cfg.color + '30' : 'transparent'}` }}>
            {/* Fuel label */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">{cfg.label}</span>
                {price?.source === 'forecourt' && (
                  <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-bold">OFFICIAL</span>
                )}
              </div>
              {price ? (
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {formatTimeSince(price.reported_at)} by {price.reporter_name}
                  {price.confirmations > 0 && (
                    <span className="ml-1.5 text-green-400">· {price.confirmations} confirmed</span>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-slate-600 mt-0.5">No price reported yet</div>
              )}
            </div>

            {/* Price */}
            <div className="text-right">
              {isDealActive ? (
                <div>
                  <div className="text-[11px] text-slate-500 line-through">{activeDeal.normal_price_cpl.toFixed(1)}¢</div>
                  <div className="text-xl font-black text-green-400">{activeDeal.sale_price_cpl.toFixed(1)}¢</div>
                </div>
              ) : price ? (
                <div className="text-xl font-black" style={{ color: cfg.color }}>
                  {price.price_cpl.toFixed(1)}<span className="text-sm font-normal text-slate-400">¢</span>
                </div>
              ) : (
                <button onClick={() => onReport?.(type)}
                        className="text-xs text-orange-400 underline">Add</button>
              )}
            </div>

            {/* Confirm */}
            {price && onConfirm && (
              <button onClick={() => onConfirm(price.id)}
                      className="flex flex-col items-center text-slate-500 hover:text-orange-400 transition-colors ml-1 min-w-[32px]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
                  <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
                </svg>
                {price.confirmations > 0 && <span className="text-[10px]">{price.confirmations}</span>}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export { FUEL_CONFIG }
