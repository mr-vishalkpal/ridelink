import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <p className="text-gray-600">Loading...</p>
  if (!user) return <Navigate to="/login" replace />

  return <Outlet />
}

export default ProtectedRoute