import { useState, useEffect, createContext, useContext } from 'react'
import client from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('fuel_token')
    if (token) {
      client.get('/auth/me')
        .then(data => setUser(data))
        .catch(() => { localStorage.removeItem('fuel_token') })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    const data = await client.post('/auth/login', { email, password })
    localStorage.setItem('fuel_token', data.token)
    setUser(data.user)
    return data.user
  }

  const register = async (email, password, display_name) => {
    const data = await client.post('/auth/register', { email, password, display_name })
    localStorage.setItem('fuel_token', data.token)
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    localStorage.removeItem('fuel_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
