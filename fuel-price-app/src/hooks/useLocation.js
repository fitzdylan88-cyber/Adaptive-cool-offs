import { useState, useEffect, useCallback } from 'react'

// Default to Dublin city centre if GPS unavailable
const DUBLIN_DEFAULT = { lat: 53.3498, lng: -6.2603 }

export function useLocation() {
  const [location, setLocation] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported')
      setLocation(DUBLIN_DEFAULT)
      setLoading(false)
      return
    }

    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setError(null)
        setLoading(false)
      },
      err => {
        setError(err.message)
        setLocation(DUBLIN_DEFAULT)
        setLoading(false)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    )
  }, [])

  useEffect(() => { fetchLocation() }, [fetchLocation])

  return { location, error, loading, refetch: fetchLocation }
}
