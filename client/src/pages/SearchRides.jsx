import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { getJson, postJson } from '../api.js'
import { PLACES, placeById } from '../places.js'

function defaultTime() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
  d.setHours(9, 0, 0, 0)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const inputClass = 'mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2'

function SearchRides() {
  const { token } = useAuth()
  const [form, setForm] = useState({
    from: PLACES[0].id,
    to: PLACES[1].id,
    time: defaultTime(),
    seats: '1',
    windowMinutes: '60',
  })
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function runSearch() {
    setError('')
    setLoading(true)

    const from = placeById(form.from)
    const to = placeById(form.to)
    const params = new URLSearchParams({
      fromLat: from.lat,
      fromLng: from.lng,
      toLat: to.lat,
      toLng: to.lng,
      time: new Date(form.time).toISOString(),
      seats: form.seats,
      windowMinutes: form.windowMinutes,
    })

    try {
      const { ok, data } = await getJson(`/api/rides/search?${params}`, token)
      if (ok) {
        setResults(data)
      } else {
        setResults(null)
        setError(data.error || 'Search failed')
      }
    } catch {
      setResults(null)
      setError('Could not reach the server')
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    setMessage(null)
    runSearch()
  }

  async function handleBook(rideId) {
    setMessage(null)
    try {
      const { ok, data } = await postJson(
        '/api/bookings',
        { rideId, seats: Number(form.seats) },
        token
      )
      if (ok) {
        setMessage({ type: 'success', text: `Booked! Fare: ₹${data.fareCharged}` })
        runSearch() // refresh so the seat count updates
      } else {
        setMessage({ type: 'error', text: data.error || 'Could not book this ride' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not reach the server' })
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Find a ride</h1>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-gray-700">
          From
          <select name="from" value={form.from} onChange={handleChange} className={inputClass}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-gray-700">
          To
          <select name="to" value={form.to} onChange={handleChange} className={inputClass}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-gray-700">
          Leaving around
          <input
            type="datetime-local"
            name="time"
            value={form.time}
            onChange={handleChange}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium text-gray-700">
          Flexibility
          <select
            name="windowMinutes"
            value={form.windowMinutes}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="60">Within 1 hour</option>
            <option value="120">Within 2 hours</option>
            <option value="240">Within 4 hours</option>
          </select>
        </label>

        <label className="text-sm font-medium text-gray-700">
          Seats needed
          <select name="seats" value={form.seats} onChange={handleChange} className={inputClass}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="self-end rounded-md bg-gray-900 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {message && (
        <p className={`mt-4 text-sm ${message.type === 'success' ? 'text-green-700' : 'text-red-600'}`}>
          {message.text}
        </p>
      )}

      {results && results.length === 0 && (
        <p className="mt-6 text-gray-600">No rides match. Try more flexibility or a different time.</p>
      )}

      <ul className="mt-6 space-y-3">
        {results?.map((ride) => (
          <li key={ride._id} className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium text-gray-900">
                  {ride.origin.address} → {ride.destination.address}
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  {new Date(ride.departureTime).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}{' '}
                  · {ride.seatsAvailable} seat{ride.seatsAvailable === 1 ? '' : 's'} left
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  Driver: {ride.driver?.name}
                  {ride.driver?.ratingCount > 0
                    ? ` · ★ ${ride.driver.avgRating.toFixed(1)} (${ride.driver.ratingCount})`
                    : ' · no ratings yet'}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Starts {ride.originDistanceKm} km from your pickup · ends{' '}
                  {ride.destinationDistanceKm} km from your drop-off · {ride.timeDiffMinutes} min
                  from your time
                </p>
              </div>

              <div className="text-right">
                <p className="text-lg font-bold text-gray-900">₹{ride.pricePerSeat}</p>
                <p className="text-xs text-gray-500">per seat</p>
                <button
                  onClick={() => handleBook(ride._id)}
                  className="mt-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
                >
                  Book
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default SearchRides