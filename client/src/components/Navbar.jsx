import { Link, NavLink } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'

function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-bold text-brand-800">
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-accent-600" aria-hidden="true">
        <path d="M3 13l2-5h14l2 5v5H3z" fill="currentColor" />
        <circle cx="7.5" cy="18" r="2" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="16.5" cy="18" r="2" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      RideLink
    </span>
  )
}

const linkClass = ({ isActive }) =>
  `text-sm font-medium ${isActive ? 'text-brand-700' : 'text-gray-600 hover:text-brand-700'}`

const plainLink = 'text-sm font-medium text-gray-600 hover:text-brand-700'

function Navbar() {
  const { user, loading, logout } = useAuth()

  return (
    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link to="/">
          <Logo />
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <a href="/#how-it-works" className={plainLink}>
            How it works
          </a>
          <a href="/#safety" className={plainLink}>
            Safety
          </a>
        </div>

        <div className="ml-auto flex items-center gap-3 sm:gap-4">
          {loading ? null : user ? (
            <>
              <NavLink to="/bookings" className={linkClass}>
                My bookings
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                Profile
              </NavLink>
              <span className="hidden text-sm text-gray-600 lg:inline">Hi, {user.name}</span>
              <button onClick={logout} className={plainLink}>
                Logout
              </button>
              <Link
                to="/rides"
                className="rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-500"
              >
                Find a ride
              </Link>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Login
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Sign up
              </NavLink>
              <Link
                to="/register"
                className="rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-500"
              >
                Find or offer a ride
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Navbar