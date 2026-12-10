import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getJson, putJson } from '../api.js'

// The server sets every link, but we still only follow in-app paths
const safeLink = (link) => typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')

const announce = () => window.dispatchEvent(new Event('notifications-changed'))

function Notifications() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const { ok, data: body } = await getJson('/api/notifications')
        if (cancelled) return
        if (ok) {
          setData(body)
          setError('')
        } else {
          setError(body.error || 'Could not load notifications')
        }
      } catch {
        if (!cancelled) setError('Could not reach the server')
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  async function open(note) {
    if (!note.readAt) {
      try {
        await putJson(`/api/notifications/${note._id}/read`)
      } catch {
        // opening the link still works if this fails
      }
      announce()
    }
    if (safeLink(note.link)) {
      navigate(note.link)
    } else {
      setReloadKey((k) => k + 1)
    }
  }

  async function markAll() {
    try {
      await putJson('/api/notifications/read-all')
    } catch {
      setError('Could not reach the server')
      return
    }
    announce()
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-brand-800">Notifications</h1>
        {data && data.unread > 0 && (
          <button onClick={markAll} className="text-sm font-medium text-brand-700 underline">
            Mark all as read ({data.unread})
          </button>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {data === null && !error && <p className="mt-6 text-gray-600">Loading...</p>}
      {data && data.items.length === 0 && (
        <p className="mt-6 text-gray-600">
          Nothing yet. You will see bookings, accepted requests, completed rides and reviews here.
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {data?.items.map((n) => (
          <li key={n._id}>
            <button
              onClick={() => open(n)}
              className={`block w-full rounded-lg border p-4 text-left ${
                n.readAt ? 'border-gray-200 bg-white' : 'border-brand-600 bg-white shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className={`font-medium ${n.readAt ? 'text-gray-700' : 'text-gray-900'}`}>{n.title}</p>
                {!n.readAt && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-accent-600" aria-label="Unread" />}
              </div>
              {n.body && <p className="mt-1 text-sm text-gray-600">{n.body}</p>}
              <p className="mt-2 text-xs text-gray-500">
                {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs text-gray-500">Notifications are kept for 30 days.</p>
    </div>
  )
}

export default Notifications