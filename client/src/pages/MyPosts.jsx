import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { getJson, putJson } from '../api.js'

const badge = {
  open: 'bg-green-100 text-green-800',
  accepted: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-gray-100 text-gray-600',
  expired: 'bg-gray-100 text-gray-600',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-blue-100 text-blue-800',
}

const when = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

function Badge({ status }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge[status] ?? ''}`}>{status}</span>
}

function MyPosts() {
  const { user } = useAuth()
  const isRider = user.role !== 'driver'
  const isDriver = user.role !== 'rider'
  const [requests, setRequests] = useState(null)
  const [rides, setRides] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [req, rd] = await Promise.all([
          isRider ? getJson('/api/requests/mine') : Promise.resolve(null),
          isDriver ? getJson('/api/rides/mine') : Promise.resolve(null),
        ])
        if (cancelled) return
        setError('')
        if (req) {
          if (req.ok) setRequests(req.data)
          else setError(req.data.error || 'Could not load your requests')
        }
        if (rd) {
          if (rd.ok) setRides(rd.data)
          else setError(rd.data.error || 'Could not load your rides')
        }
      } catch {
        if (!cancelled) setError('Could not reach the server')
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [isRider, isDriver, reloadKey])

  async function act(path, okText) {
    setMessage(null)
    try {
      const { ok, data } = await putJson(path)
      if (ok) {
        setMessage({ type: 'success', text: okText })
        setReloadKey((k) => k + 1)
      } else {
        setMessage({ type: 'error', text: data.error || 'That did not work' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not reach the server' })
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-brand-800">My posts</h1>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {message && (
        <p className={`mt-4 text-sm ${message.type === 'success' ? 'text-green-700' : 'text-red-600'}`}>{message.text}</p>
      )}

      {isRider && (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Ride requests I posted</h2>
            <Link to="/post-ride" className="text-sm font-medium text-brand-700 underline">
              Post a request
            </Link>
          </div>
          {requests === null && !error && <p className="mt-3 text-gray-600">Loading...</p>}
          {requests && requests.length === 0 && <p className="mt-3 text-gray-600">No requests yet.</p>}
          <ul className="mt-3 space-y-3">
            {requests?.map((r) => {
              const status = r.expired ? 'expired' : r.status
              return (
                <li key={r._id} className="rounded-lg border border-gray-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-gray-900">
                        {r.origin.address} → {r.destination.address}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        {when(r.departureTime)} · {r.seatsNeeded} seat{r.seatsNeeded === 1 ? '' : 's'} ·{' '}
                        {r.maxPricePerSeat == null ? 'no price limit' : `up to ₹${r.maxPricePerSeat} per seat`}
                      </p>
                      {r.status === 'accepted' && r.driver && (
                        <p className="mt-1 text-sm text-gray-600">
                          Accepted by {r.driver.name}. You are booked on their ride.
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge status={status} />
                      {r.status === 'open' && !r.expired && (
                        <button
                          onClick={() => act(`/api/requests/${r._id}/cancel`, 'Request cancelled.')}
                          className="mt-2 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                      )}
                      {r.status === 'accepted' && r.rideId && (
                        <Link
                          to={`/rides/${r.rideId}/chat`}
                          className="mt-2 block rounded-md border border-gray-300 px-3 py-1.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                          Chat
                        </Link>
                      )}
                    </div>
                  </div>
                  {r.status === 'accepted' && (
                    <p className="mt-2 text-xs text-gray-500">
                      Your booking is in{' '}
                      <Link to="/bookings" className="underline">
                        My bookings
                      </Link>
                      , where you can cancel it, use SOS and rate the ride.
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {isDriver && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Rides I posted</h2>
            <Link to="/post-ride" className="text-sm font-medium text-brand-700 underline">
              Post a ride
            </Link>
          </div>
          {rides === null && !error && <p className="mt-3 text-gray-600">Loading...</p>}
          {rides && rides.length === 0 && <p className="mt-3 text-gray-600">No rides yet.</p>}
          <ul className="mt-3 space-y-3">
            {rides?.map((r) => (
              <li key={r._id} className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-gray-900">
                      {r.origin.address} → {r.destination.address}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {when(r.departureTime)} · {r.seatsAvailable} of {r.seatsTotal} seats left · ₹{r.pricePerSeat} per seat
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge status={r.status} />
                    <Link
                      to={`/rides/${r._id}/chat`}
                      className="mt-2 block rounded-md border border-gray-300 px-3 py-1.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Chat
                    </Link>
                    {r.status === 'active' && (
                      <button
                        onClick={() => act(`/api/rides/${r._id}/complete`, 'Ride marked as completed.')}
                        className="mt-2 block w-full rounded-md bg-brand-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
                      >
                        Complete ride
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default MyPosts