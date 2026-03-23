import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import FuelPriceGrid from '../components/FuelPriceGrid.jsx'
import FlashDealBanner from '../components/FlashDealBanner.jsx'
import client from '../api/client.js'
import { useAuth } from '../hooks/useAuth.jsx'

export default function StationDetailScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const qc = useQueryClient()

  const { data: station, isLoading } = useQuery({
    queryKey: ['station', id],
    queryFn: () => client.get(`/stations/${id}`),
  })

  const confirmMutation = useMutation({
    mutationFn: (priceId) => client.post(`/prices/${priceId}/confirm`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['station', id] }),
    onError: (err) => alert(err.error || 'Could not confirm price'),
  })

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-orange-400/30 border-t-orange-400 rounded-full animate-spin"/>
      </div>
    )
  }

  if (!station) return null

  const activeDeal = station.active_deals?.[0] || null

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => navigate(-1)}
                  className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center flex-shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-white truncate">{station.name}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              {station.always_open && (
                <span className="text-xs text-green-400 font-semibold">Open 24 hours</span>
              )}
              {station.brand && <span className="text-xs text-slate-400">{station.brand}</span>}
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="flex items-start gap-2 text-sm text-slate-400">
          <svg className="mt-0.5 flex-shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <span>{station.address}{station.eircode ? `, ${station.eircode}` : ''}</span>
        </div>

        {/* Action row */}
        <div className="flex gap-3 mt-3">
          <button className="flex-1 h-10 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium flex items-center justify-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>
            </svg>
            Save
          </button>
          <button
            onClick={() => {
              if (navigator.share) navigator.share({ title: station.name, url: window.location.href })
            }}
            className="flex-1 h-10 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium flex items-center justify-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
            Share
          </button>
          <button
            onClick={() => navigate(`/submit?station=${station.id}`)}
            className="flex-1 h-10 rounded-xl bg-orange-500 text-white text-sm font-medium flex items-center justify-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
            </svg>
            Report
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* Flash deal banner */}
        {activeDeal && <FlashDealBanner deal={activeDeal} />}

        {/* Prices */}
        <div>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Fuel Prices</h2>
          <FuelPriceGrid
            prices={station.prices}
            activeDeal={activeDeal}
            onConfirm={user ? (priceId) => confirmMutation.mutate(priceId) : () => navigate('/auth')}
            onReport={(fuelType) => navigate(`/submit?station=${station.id}&fuel=${fuelType}`)}
          />
        </div>

        {!user && (
          <button onClick={() => navigate('/auth')}
                  className="w-full py-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400 text-sm font-medium">
            Sign in to confirm prices & earn points
          </button>
        )}
      </div>
    </div>
  )
}
