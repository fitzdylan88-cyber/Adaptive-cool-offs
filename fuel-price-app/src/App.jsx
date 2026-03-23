import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import HomeScreen from './screens/HomeScreen.jsx'
import StationDetailScreen from './screens/StationDetailScreen.jsx'
import SubmitPriceScreen from './screens/SubmitPriceScreen.jsx'
import FlashDealsScreen from './screens/FlashDealsScreen.jsx'
import LeaderboardScreen from './screens/LeaderboardScreen.jsx'
import AuthScreen from './screens/AuthScreen.jsx'
import ProfileScreen from './screens/ProfileScreen.jsx'
import NavBar from './components/NavBar.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/station/:id" element={<StationDetailScreen />} />
          <Route path="/submit" element={<SubmitPriceScreen />} />
          <Route path="/deals" element={<FlashDealsScreen />} />
          <Route path="/leaderboard" element={<LeaderboardScreen />} />
          <Route path="/auth" element={<AuthScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <NavBar />
      </div>
    </BrowserRouter>
  )
}
