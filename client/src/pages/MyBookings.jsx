import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getJson, putJson } from '../api.js'
import ReviewForm from '../components/ReviewForm.jsx'
import SosButton from '../components/SosButton.jsx'

const ACTIVE = ['pending', 'confirmed']

const statusStyles = {
  confirmed: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-gray-100 text-gray-600',
  completed: 'bg-blue-100 text-blue-800',
}

function MyBookings() {
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [reviewingId, setReviewingId] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const { ok, data } = await getJson('/api/bookings/me')
        if (cancelled) return
        if (ok) {
          setBookings(data)
          setError('')
        } else {
          setError(data.error || 'Could not load bookings')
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

  async function handleCancel(id) {
    if (!window.confirm('Cancel this booking?')) return
    setMessage(null)

    try {
      const { ok, data } = await putJson(`/api/bookings/${id}/cancel`)
      if (ok) {
        setMessage({ type: 'success', text: 'Booking cancelled.' })
        setReloadKey((k) => k + 1)
      } else {
        setMessage({ type: 'error', text: data.error || 'Could not cancel this booking' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not reach the server' })
    }
  }

  function handleReviewDone() {
    setReviewingId(null)
    setMessage({ type: 'success', text: 'Thanks for your review.' })
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-brand-800">My bookings</h1>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {message && (
        <p
          className={`mt-4 text-sm ${message.type === 'success' ? 'text-green-700' : 'text-red-600'}`}
        >
          {message.text}
        </p>
      )}

      {bookings === null && !error && <p className="mt-6 text-gray-600">Loading...</p>}

      {bookings && bookings.length === 0 && (
        <p className="mt-6 text-gray-600">
          No bookings yet.{' '}
          <Link to="/rides" className="font-medium text-brand-700 underline">
            Find a ride
          </Link>
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {bookings?.map((b) => (
          <li key={b._id} className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium text-gray-900">
                  {b.ride
                    ? `${b.ride.origin.address} → ${b.ride.destination.address}`
                    : 'This ride is no longer available'}
                </p>
                {b.ride && (
                  <p className="mt-1 text-sm text-gray-600">
                    {new Date(b.ride.departureTime).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                )}
                <p className="mt-1 text-sm text-gray-600">
                  {b.seatsBooked} seat{b.seatsBooked === 1 ? '' : 's'} · ₹{b.fareCharged}
                  {b.ride?.driver?.name ? ` · Driver: ${b.ride.driver.name}` : ''}
                </p>
              </div>

              <div className="text-right">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[b.status] ?? ''}`}
                >
                  {b.status}
                </span>

                {b.ride && ['confirmed', 'completed'].includes(b.status) && (
                  <Link
                    to={`/rides/${b.ride._id}/chat`}
                    className="mt-2 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Chat
                  </Link>
                )}

                {ACTIVE.includes(b.status) && (
                  <button
                    onClick={() => handleCancel(b._id)}
                    className="mt-2 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                )}

                {b.status === 'completed' && b.reviewed && (
                  <p className="mt-2 text-xs text-gray-500">You reviewed this ride</p>
                )}

                {b.status === 'completed' && !b.reviewed && reviewingId !== b._id && (
                  <button
                    onClick={() => setReviewingId(b._id)}
                    className="mt-2 block w-full rounded-md bg-brand-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
                  >
                    Rate
                  </button>
                )}
              </div>
            </div>

            {b.status === 'confirmed' && b.ride && <SosButton rideId={b.ride._id} />}

            {reviewingId === b._id && (
              <ReviewForm
                bookingId={b._id}
                onDone={handleReviewDone}
                onCancel={() => setReviewingId(null)}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default MyBookings