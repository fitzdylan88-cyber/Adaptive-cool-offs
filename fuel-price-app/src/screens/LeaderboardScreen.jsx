import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import client from '../api/client.js'
import { useAuth } from '../hooks/useAuth.jsx'

const MEDALS = ['🥇', '🥈', '🥉']

export default function LeaderboardScreen() {
  const [period, setPeriod] = useState('week')
  const { user } = useAuth()

  const { data: leaders = [], isLoading } = useQuery({
    queryKey: ['leaderboard', period],
    queryFn: () => client.get(`/leaderboard?period=${period}`),
    refetchInterval: 60_000,
  })

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-4">
        <h1 className="text-lg font-bold text-white">🏆 Leaderboard</h1>
        <p className="text-xs text-slate-400 mt-0.5">Top fuel price reporters in Ireland</p>

        {/* Period toggle */}
        <div className="flex mt-3 bg-slate-800 rounded-xl p-1">
          {[['week', 'This Week'], ['alltime', 'All Time']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setPeriod(key)}
              className={`flex-1 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                period === key ? 'bg-orange-500 text-white' : 'text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-orange-400/30 border-t-orange-400 rounded-full animate-spin"/>
          </div>
        )}

        {leaders.map((leader, i) => {
          const isMe = user && leader.id === user.id
          const medal = MEDALS[i] || null
          const points = period === 'week' ? leader.weekly_points : leader.points

          return (
            <div key={leader.id}
                 className={`flex items-center gap-3 px-4 py-3 border-b border-slate-800/50 ${isMe ? 'bg-orange-500/5' : ''}`}>
              {/* Rank */}
              <div className="w-8 text-center flex-shrink-0">
                {medal ? (
                  <span className="text-xl">{medal}</span>
                ) : (
                  <span className="text-sm font-bold text-slate-500">{leader.rank}</span>
                )}
              </div>

              {/* Avatar */}
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                isMe ? 'bg-orange-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}>
                {leader.display_name.slice(0, 1).toUpperCase()}
              </div>

              {/* Name + stats */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-semibold ${isMe ? 'text-orange-400' : 'text-white'} truncate`}>
                    {leader.display_name}{isMe ? ' (you)' : ''}
                  </span>
                  {leader.streak_days >= 3 && (
                    <span className="text-xs">🔥{leader.streak_days}</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {period === 'week'
                    ? `${leader.weekly_reports || 0} reports this week`
                    : `${leader.total_reports || 0} total reports`}
                </div>
              </div>

              {/* Points */}
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-black text-white">{points || 0}</div>
                <div className="text-[10px] text-slate-500">pts</div>
              </div>
            </div>
          )
        })}

        {!isLoading && leaders.length === 0 && (
          <div className="text-center py-16 text-slate-500 text-sm">
            No data yet. Be the first to report a price!
          </div>
        )}
      </div>
    </div>
  )
}
