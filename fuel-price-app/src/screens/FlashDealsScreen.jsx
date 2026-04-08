import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import FlashDealBanner from '../components/FlashDealBanner.jsx'
import { useLocation } from '../hooks/useLocation.js'
import client from '../api/client.js'

export default function FlashDealsScreen() {
  const navigate = useNavigate()
  const { location } = useLocation()

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ['deals-nearby', location?.lat, location?.lng],
    queryFn: () => client.get(`/deals/nearby?lat=${location.lat}&lng=${location.lng}`),
    enabled: !!location,
    refetchInterval: 30_000,
  })

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-4">
        <h1 className="text-lg font-bold text-white">⚡ Flash Deals</h1>
        <p className="text-xs text-slate-400 mt-0.5">Limited-time price drops from verified forecourts</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-orange-400/30 border-t-orange-400 rounded-full animate-spin"/>
          </div>
        )}

        {!isLoading && deals.length === 0 && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">⚡</div>
            <h2 className="text-lg font-bold text-white mb-2">No active deals nearby</h2>
            <p className="text-slate-400 text-sm">Check back later — forecourts post flash deals throughout the day</p>
          </div>
        )}

        {deals.map(deal => (
          <button
            key={deal.id}
            onClick={() => navigate(`/station/${deal.station_id}`)}
            className="w-full text-left space-y-2 card p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-white">{deal.station_name}</div>
                <div className="text-xs text-slate-400 mt-0.5">{deal.address}</div>
              </div>
              <div className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-lg flex-shrink-0">
                {deal.distance_km < 1
                  ? `${Math.round(deal.distance_km * 1000)}m`
                  : `${deal.distance_km.toFixed(1)}km`}
              </div>
            </div>
            <FlashDealBanner deal={deal} />
          </button>
        ))}
      </div>
    </div>
  )
}
