import React, { useState, useEffect } from 'react'
import { FUEL_CONFIG } from './FuelPriceGrid.jsx'

function useCountdown(endsAt) {
  const [ms, setMs] = useState(() => new Date(endsAt) - Date.now())
  useEffect(() => {
    const id = setInterval(() => setMs(new Date(endsAt) - Date.now()), 1000)
    return () => clearInterval(id)
  }, [endsAt])
  return Math.max(0, ms)
}

function formatMs(ms) {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

export default function FlashDealBanner({ deal }) {
  const remaining = useCountdown(deal.ends_at)
  const fuelCfg = FUEL_CONFIG[deal.fuel_type] || {}
  const saving = (deal.normal_price_cpl - deal.sale_price_cpl).toFixed(1)

  if (remaining <= 0) return null

  return (
    <div className="rounded-xl p-3 flex items-center gap-3"
         style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(16,185,129,0.1))', border: '1px solid rgba(34,197,94,0.4)' }}>
      <div className="text-2xl">⚡</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold text-green-400">{deal.title}</div>
        <div className="text-[11px] text-slate-400 mt-0.5">
          Save {saving}¢/L · {fuelCfg.label || deal.fuel_type}
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="text-xl font-black text-green-400">{deal.sale_price_cpl.toFixed(1)}¢</div>
        <div className="text-[10px] text-slate-400">{formatMs(remaining)} left</div>
      </div>
    </div>
  )
}
