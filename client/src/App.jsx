import { Routes, Route, Link } from 'react-router'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="flex gap-4 border-b bg-white px-6 py-4">
        <Link to="/" className="font-bold text-gray-900">
          RideLink
        </Link>
        <Link to="/login" className="text-gray-600 hover:text-gray-900">
          Login
        </Link>
        <Link to="/register" className="text-gray-600 hover:text-gray-900">
          Register
        </Link>
      </nav>

      <main className="p-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>
    </div>
  )
}

export default App