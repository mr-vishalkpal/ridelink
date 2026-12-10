import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { getJson } from '../api.js'

const POLL_MS = 30000

function NotificationBell() {
  const [unread, setUnread] = useState(0)
  const location = useLocation()

  useEffect(() => {
    let cancelled = false

    async function refresh() {
      try {
        const { ok, data } = await getJson('/api/notifications/unread-count')
        if (!cancelled && ok) setUnread(data.unread)
      } catch {
        // keep the last value shown
      }
    }

    refresh()
    const timer = setInterval(refresh, POLL_MS)
    window.addEventListener('notifications-changed', refresh)
    window.addEventListener('focus', refresh)

    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('notifications-changed', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [location.pathname])

  return (
    <Link
      to="/notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      className="relative rounded-md p-2 text-gray-700 hover:bg-gray-100"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
      </svg>
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-600 px-1 text-xs font-bold text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  )
}

export default NotificationBell