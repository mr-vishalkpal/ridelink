import { Routes, Route, Link } from 'react-router'
import { useAuth } from './context/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Profile from './pages/Profile.jsx'
import SearchRides from './pages/SearchRides.jsx'
import MyBookings from './pages/MyBookings.jsx'
  import ChatRoom from './pages/ChatRoom.jsx'
  import SosTrack from './pages/SosTrack.jsx'

function App() {
  const { user, loading, logout } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="flex items-center gap-4 border-b bg-white px-6 py-4">
        <Link to="/" className="font-bold text-gray-900">
          RideLink
        </Link>

        <div className="ml-auto flex items-center gap-4">
          {loading ? null : user ? (
            <>
              <Link to="/rides" className="text-gray-600 hover:text-gray-900">
                Find rides
              </Link>
              <Link to="/bookings" className="text-gray-600 hover:text-gray-900">
                My bookings
              </Link>
              <Link to="/profile" className="text-gray-600 hover:text-gray-900">
                Profile
              </Link>
              <span className="text-gray-600">Hi, {user.name}</span>
              <button onClick={logout} className="text-gray-600 hover:text-gray-900">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-600 hover:text-gray-900">
                Login
              </Link>
              <Link to="/register" className="text-gray-600 hover:text-gray-900">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="p-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/rides" element={<SearchRides />} />
            <Route path="/bookings" element={<MyBookings />} />
              <Route path="/rides/:id/chat" element={<ChatRoom />} />
                <Route path="/sos/track/:token" element={<SosTrack />} />
          </Route>
        </Routes>
      </main>
    </div>
  )
}

export default App