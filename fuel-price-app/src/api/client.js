import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api/v1` : '/api/v1',
  timeout: 10000,
})

client.interceptors.request.use(config => {
  const token = localStorage.getItem('fuel_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  res => res.data,
  err => Promise.reject(err.response?.data || { error: 'Network error' })
)

export default client
