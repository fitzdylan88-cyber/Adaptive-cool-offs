import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'

export default function AuthScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { login, register } = useAuth()
  const [tab, setTab] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({ email: '', password: '', display_name: '' })
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (tab === 'login') {
        await login(form.email, form.password)
      } else {
        if (!form.display_name) return setError('Display name is required')
        await register(form.email, form.password, form.display_name)
      }
      navigate(params.get('from') || '/')
    } catch (err) {
      setError(err.error || 'Something went wrong')
    } finally {
      setLoading(false)
    }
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
        <h1 className="text-lg font-bold text-white">
          {tab === 'login' ? 'Sign In' : 'Create Account'}
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Hero */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">⛽</div>
          <h2 className="text-xl font-bold text-white">FuelFinder Ireland</h2>
          <p className="text-slate-400 text-sm mt-1">Report prices, earn points, save money</p>
        </div>

        {/* Tab toggle */}
        <div className="flex bg-slate-800 rounded-xl p-1 mb-6">
          {[['login', 'Sign In'], ['register', 'Register']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => { setTab(key); setError('') }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === key ? 'bg-orange-500 text-white' : 'text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Display Name</label>
              <input
                value={form.display_name}
                onChange={set('display_name')}
                placeholder="e.g. Dave M"
                className="mt-2 w-full h-12 card px-4 text-white placeholder-slate-600 text-sm outline-none"
                required
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="you@example.ie"
              className="mt-2 w-full h-12 card px-4 text-white placeholder-slate-600 text-sm outline-none"
              required
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              placeholder={tab === 'register' ? 'At least 8 characters' : '••••••••'}
              className="mt-2 w-full h-12 card px-4 text-white placeholder-slate-600 text-sm outline-none"
              required
              minLength={tab === 'register' ? 8 : undefined}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-orange-500 text-white font-bold text-base mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
            ) : tab === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {tab === 'register' && (
          <p className="text-center text-xs text-slate-500 mt-4">
            By creating an account you agree to report honest prices
          </p>
        )}
      </div>
    </div>
  )
}
