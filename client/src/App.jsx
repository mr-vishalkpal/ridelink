import { Routes, Route } from 'react-router'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import PageContainer from './components/PageContainer.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Profile from './pages/Profile.jsx'
import SearchRides from './pages/SearchRides.jsx'
import MyBookings from './pages/MyBookings.jsx'
import ChatRoom from './pages/ChatRoom.jsx'
import SosTrack from './pages/SosTrack.jsx'
import PostRide from './pages/PostRide.jsx'
import RideRequests from './pages/RideRequests.jsx'
import MyPosts from './pages/MyPosts.jsx'
import Notifications from './pages/Notifications.jsx'

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-brand-50">
      <Navbar />

      <main className="flex-1">
        <Routes>
          {/* Home is full width and manages its own sections */}
          <Route path="/" element={<Home />} />

          <Route element={<PageContainer />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Public: a trusted contact opens this without an account */}
            <Route path="/sos/track/:token" element={<SosTrack />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/rides" element={<SearchRides />} />
              <Route path="/bookings" element={<MyBookings />} />
              <Route path="/rides/:id/chat" element={<ChatRoom />} />
              <Route path="/post-ride" element={<PostRide />} />
              <Route path="/requests" element={<RideRequests />} />
              <Route path="/my-posts" element={<MyPosts />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>
          </Route>
        </Routes>
      </main>

      <Footer />
    </div>
  )
}

export default App