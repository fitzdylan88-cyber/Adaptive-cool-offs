import React, { useEffect, useRef } from 'react'

// Leaflet is loaded via CDN in index.html; access via window.L
function getL() { return window.L }

const DARK_TILES = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'

export default function MapView({ stations = [], center, zoom = 13, selectedFuel = 'PETROL', onStationClick, userLocation }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const userMarkerRef = useRef(null)

  // Init map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const L = getL()
    if (!L) return

    const map = L.map(containerRef.current, {
      center: center ? [center.lat, center.lng] : [53.3498, -6.2603],
      zoom,
      zoomControl: false,
      attributionControl: true,
    })

    L.tileLayer(DARK_TILES, { attribution: TILE_ATTR, maxZoom: 19 }).addTo(map)
    L.control.zoom({ position: 'topright' }).addTo(map)

    mapRef.current = map
    return () => { map.remove(); mapRef.current = null }
  }, [])

  // Update center when location changes
  useEffect(() => {
    if (!mapRef.current || !center) return
    mapRef.current.setView([center.lat, center.lng], mapRef.current.getZoom())
  }, [center])

  // User location marker (blue dot)
  useEffect(() => {
    if (!mapRef.current || !userLocation) return
    const L = getL()
    if (userMarkerRef.current) userMarkerRef.current.remove()
    const icon = L.divIcon({
      html: '<div style="width:14px;height:14px;background:#3b82f6;border:3px solid white;border-radius:50%;box-shadow:0 0 0 4px rgba(59,130,246,0.3)"></div>',
      className: '',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    })
    userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], { icon }).addTo(mapRef.current)
  }, [userLocation])

  // Station markers
  useEffect(() => {
    if (!mapRef.current) return
    const L = getL()

    // Remove old markers
    markersRef.current.forEach(m => m.remove())
    markersRef.current = []

    stations.forEach(station => {
      const hasDeal = station.has_active_deal
      const price = hasDeal && station.sale_price_cpl
        ? station.sale_price_cpl
        : station.price_cpl

      const priceText = price ? `${price.toFixed(1)}¢` : '?'
      const cls = hasDeal ? 'price-pin deal' : price ? 'price-pin' : 'price-pin no-price'

      const icon = L.divIcon({
        html: `<div class="${cls}" style="position:relative">${hasDeal ? '⚡' : ''}${priceText}</div>`,
        className: '',
        iconSize: null,
        iconAnchor: [0, 28],
      })

      const marker = L.marker([station.lat, station.lng], { icon })
        .addTo(mapRef.current)
        .on('click', () => onStationClick?.(station))

      markersRef.current.push(marker)
    })
  }, [stations, selectedFuel, onStationClick])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}
