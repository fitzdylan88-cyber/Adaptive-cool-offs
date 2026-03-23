import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../hooks/useAuth.jsx'
import { FuelBadge, formatTimeSince } from '../components/FuelPriceGrid.jsx'
import client from '../api/client.js'

const BADGES = [
  { id: 'early_bird', name: 'Early Bird', icon: '🐦', desc: 'First to report at a station' },
  { id: 'fuel_scout', name: 'Fuel Scout', icon: '🔍', desc: '50 price reports' },
  { id: 'trusted_source', name: 'Trusted Source', icon: '✅', desc: '100 confirmations received' },
  { id: 'on_fire', name: 'On Fire', icon: '🔥', desc: '7-day streak' },
  { id: 'century', name: 'Century', icon: '💯', desc: '100 price reports' },
]

export default function ProfileScreen() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const { data: stats } = useQuery({
    queryKey: ['user-stats'],
    queryFn: () => client.get('/users/me/stats'),
    enabled: !!user,
  })

  if (!user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 px-6 text-center">
        <div className="text-5xl mb-4">👤</div>
        <h2 className="text-xl font-bold text-white mb-2">Sign in to see your profile</h2>
        <p className="text-slate-400 text-sm mb-6">Track your points, badges, and submission streak</p>
        <button onClick={() => navigate('/auth')}
                className="w-full max-w-xs py-4 rounded-2xl bg-orange-500 text-white font-bold text-base">
          Sign In / Register
        </button>
      </div>
    )
  }

  const badgeIds = new Set((stats?.badges || []).map(b => b.id))

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 pt-4 pb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-orange-500 flex items-center justify-center text-white text-2xl font-black">
            {user.display_name.slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-white">{user.display_name}</h1>
            <div className="text-xs text-slate-400 mt-0.5">{user.email}</div>
            {user.role === 'forecourt' && (
              <span className="inline-block mt-1 text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-bold">
                VERIFIED FORECOURT
              </span>
            )}
          </div>
          <button onClick={logout}
                  className="text-xs text-slate-500 underline">Sign out</button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            { label: 'Points', value: stats?.points ?? user.points ?? 0 },
            { label: 'Reports', value: stats?.report_count ?? 0 },
            { label: 'Rank', value: stats?.rank ? `#${stats.rank}` : '—' },
          ].map(({ label, value }) => (
            <div key={label} className="card p-3 text-center">
              <div className="text-xl font-black text-white">{value}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Streak */}
        {(stats?.streak_days ?? 0) > 0 && (
          <div className="card p-4 flex items-center gap-3">
            <div className="text-3xl">🔥</div>
            <div>
              <div className="text-base font-bold text-white">{stats.streak_days}-day streak!</div>
              <div className="text-xs text-slate-400 mt-0.5">Keep reporting to extend your streak and earn bonus points</div>
            </div>
          </div>
        )}

        {/* Badges */}
        <div>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Badges</h2>
          <div className="grid grid-cols-3 gap-2">
            {BADGES.map(badge => {
              const earned = badgeIds.has(badge.id)
              return (
                <div key={badge.id}
                     className={`card p-3 text-center ${earned ? '' : 'opacity-30'}`}>
                  <div className="text-2xl mb-1">{badge.icon}</div>
                  <div className="text-[11px] font-semibold text-white">{badge.name}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{badge.desc}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Recent reports */}
        {stats?.recent_reports?.length > 0 && (
          <div>
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Recent Reports</h2>
            <div className="space-y-2">
              {stats.recent_reports.map(r => (
                <div key={r.id} className="card p-3 flex items-center gap-3">
                  <FuelBadge fuelType={r.fuel_type} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">{r.station_name}</div>
                    <div className="text-[11px] text-slate-500">{formatTimeSince(r.reported_at)}</div>
                  </div>
                  <div className="text-sm font-bold text-white">{r.price_cpl.toFixed(1)}¢</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Forecourt verification CTA */}
        {user.role === 'user' && (
          <div className="card p-4 border border-green-500/20">
            <h3 className="text-sm font-bold text-white mb-1">Own a forecourt?</h3>
            <p className="text-xs text-slate-400 mb-3">Get verified to post official prices and flash deals. Stand out from competitors.</p>
            <button className="text-sm text-green-400 font-semibold underline">Apply for verification →</button>
          </div>
        )}
      </div>
    </div>
  )
}
