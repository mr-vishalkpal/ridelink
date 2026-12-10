import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import NotificationBell from './NotificationBell.jsx'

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

const SITE_LINKS = [
  { to: '/', label: 'Home', end: true },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#safety', label: 'Safety' },
]

const ctaClass =
  'rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-500'

function NavItem({ item, mobile = false, onClick }) {
  const base = mobile ? 'block py-2 text-base font-medium' : 'text-sm font-medium'

  if (item.href) {
    return (
      <a href={item.href} onClick={onClick} className={`${base} text-gray-600 hover:text-brand-700`}>
        {item.label}
      </a>
    )
  }

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        `${base} ${isActive ? 'text-brand-700' : 'text-gray-600 hover:text-brand-700'}`
      }
    >
      {item.label}
    </NavLink>
  )
}

function Navbar() {
  const { user, loading, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  const accountLinks = loading
    ? []
    : user
      ? [
          { to: '/post-ride', label: 'Post a ride' },
          ...(user.role === 'rider' ? [] : [{ to: '/requests', label: 'Requests' }]),
          { to: '/my-posts', label: 'My posts' },
          { to: '/bookings', label: 'My bookings' },
          { to: '/profile', label: 'Profile' },
        ]
      : [
          { to: '/login', label: 'Login' },
          { to: '/register', label: 'Sign up' },
        ]

  const cta = user ? { to: '/rides', label: 'Find a ride' } : { to: '/register', label: 'Find or offer a ride' }

  function handleLogout() {
    close()
    logout()
  }

  return (
    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link to="/" onClick={close}>
          <Logo />
        </Link>

        {!user && (
          <div className="hidden items-center gap-6 lg:flex">
            {SITE_LINKS.map((item) => (
              <NavItem key={item.label} item={item} />
            ))}
          </div>
        )}

        <div className="ml-auto hidden items-center gap-4 lg:flex">
          {accountLinks.map((item) => (
            <NavItem key={item.label} item={item} />
          ))}
          {user && <NotificationBell />}
          {user ? (
            <>
              <span className="hidden text-sm text-gray-600 xl:inline">Hi, {user.name}</span>
              <button onClick={handleLogout} className="text-sm font-medium text-gray-600 hover:text-brand-700">
                Logout
              </button>
            </>
          ) : null}
          {!loading && (
            <Link to={cta.to} className={ctaClass}>
              {cta.label}
            </Link>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 lg:hidden">
          {user && <NotificationBell />}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="rounded-md p-2 text-gray-700 hover:bg-gray-100"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-gray-100 px-4 pb-4 lg:hidden">
          <div className="flex flex-col">
            {SITE_LINKS.map((item) => (
              <NavItem key={item.label} item={item} mobile onClick={close} />
            ))}
            {accountLinks.map((item) => (
              <NavItem key={item.label} item={item} mobile onClick={close} />
            ))}
            {user ? (
              <button onClick={handleLogout} className="py-2 text-left text-base font-medium text-gray-600">
                Logout
              </button>
            ) : null}
          </div>

          {!loading && (
            <Link to={cta.to} onClick={close} className={`${ctaClass} mt-3 block text-center`}>
              {cta.label}
            </Link>
          )}
        </div>
      )}
    </header>
  )
}

export default Navbar