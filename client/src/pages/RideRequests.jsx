import { useState } from 'react'
import { Link } from 'react-router'
import { getJson, postJson } from '../api.js'
import { PLACES, placeById } from '../places.js'
import { defaultTime } from '../utils/time.js'

const inputClass = 'mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2'

function RequestCard({ request, onAccepted }) {
  const [price, setPrice] = useState(String(request.maxPricePerSeat ?? 40))
  const [carSeats, setCarSeats] = useState(String(Math.min(8, Math.max(request.seatsNeeded, 3))))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function accept() {
    if (price.trim() === '') {
      setError('Enter a price per seat')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { ok, data } = await postJson(`/api/requests/${request._id}/accept`, {
        pricePerSeat: Number(price),
        seatsTotal: Number(carSeats),
      })
      if (ok) {
        onAccepted(request._id, data)
      } else {
        setError(data.details?.[0]?.message || data.error || 'Could not accept this request')
      }
    } catch {
      setError('Could not reach the server')
    } finally {
      setBusy(false)
    }
  }

  const seatOptions = []
  for (let n = request.seatsNeeded; n <= 8; n++) seatOptions.push(n)

  return (
    <li className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="font-medium text-gray-900">
        {request.origin.address} → {request.destination.address}
      </p>
      <p className="mt-1 text-sm text-gray-600">
        {new Date(request.departureTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}{' '}
        · needs {request.seatsNeeded} seat{request.seatsNeeded === 1 ? '' : 's'} ·{' '}
        {request.maxPricePerSeat === null ? 'no price limit' : `up to ₹${request.maxPricePerSeat} per seat`}
      </p>
      <p className="mt-1 text-sm text-gray-600">
        Rider: {request.rider.name}
        {request.rider.ratingCount > 0
          ? ` · ★ ${request.rider.avgRating.toFixed(1)} (${request.rider.ratingCount})`
          : ' · no ratings yet'}
      </p>
      <p className="mt-1 text-xs text-gray-500">
        Starts {request.originDistanceKm} km from your start · ends {request.destinationDistanceKm} km from your
        end · {request.timeDiffMinutes} min from your time
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-gray-700">
          Your price per seat (₹)
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputClass} w-36`} />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Seats in your car
          <select value={carSeats} onChange={(e) => setCarSeats(e.target.value)} className={`${inputClass} w-28`}>
            {seatOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={accept}
          disabled={busy}
          className="rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {busy ? 'Accepting...' : 'Accept this request'}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </li>
  )
}

function RideRequests() {
  const [form, setForm] = useState({
    from: PLACES[0].id,
    to: PLACES[1].id,
    time: defaultTime(),
    seats: '4',
    windowMinutes: '60',
  })
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [accepted, setAccepted] = useState(null)
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setAccepted(null)

    const when = new Date(form.time)
    if (Number.isNaN(when.getTime())) {
      setError('Choose a date and time')
      return
    }

    const from = placeById(form.from)
    const to = placeById(form.to)
    const params = new URLSearchParams({
      fromLat: from.lat,
      fromLng: from.lng,
      toLat: to.lat,
      toLng: to.lng,
      time: when.toISOString(),
      seats: form.seats,
      windowMinutes: form.windowMinutes,
    })

    setLoading(true)
    try {
      const { ok, data } = await getJson(`/api/requests/search?${params}`)
      if (ok) {
        setResults(data)
      } else {
        setResults(null)
        setError(data.details?.[0]?.message || data.error || 'Search failed')
      }
    } catch {
      setResults(null)
      setError('Could not reach the server')
    } finally {
      setLoading(false)
    }
  }

  function handleAccepted(requestId, data) {
    setResults((prev) => (prev ? prev.filter((r) => r._id !== requestId) : prev))
    setAccepted(data)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-brand-800">Ride requests</h1>
      <p className="mt-1 text-sm text-gray-600">
        Riders who need a ride near your route. When you accept one, a ride is created and the rider is booked.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-gray-700">
          Your route starts at
          <select name="from" value={form.from} onChange={handleChange} className={inputClass}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          and ends at
          <select name="to" value={form.to} onChange={handleChange} className={inputClass}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          You leave around
          <input type="datetime-local" name="time" value={form.time} onChange={handleChange} className={inputClass} />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Flexibility
          <select name="windowMinutes" value={form.windowMinutes} onChange={handleChange} className={inputClass}>
            <option value="60">Within 1 hour</option>
            <option value="120">Within 2 hours</option>
            <option value="240">Within 4 hours</option>
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Free seats in your car
          <select name="seats" value={form.seats} onChange={handleChange} className={inputClass}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading}
          className="self-end rounded-md bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Find requests'}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {accepted && (
        <p className="mt-4 text-sm text-green-700">
          Accepted. Your ride is created and the rider is booked (fare ₹{accepted.fareCharged}).{' '}
          <Link to={`/rides/${accepted.rideId}/chat`} className="font-medium underline">
            Open the chat
          </Link>{' '}
          or{' '}
          <Link to="/my-posts" className="font-medium underline">
            see my posts
          </Link>
          .
        </p>
      )}

      {results && results.length === 0 && (
        <p className="mt-6 text-gray-600">No requests match. Try more flexibility or a different time.</p>
      )}

      <ul className="mt-6 space-y-3">
        {results?.map((r) => (
          <RequestCard key={r._id} request={r} onAccepted={handleAccepted} />
        ))}
      </ul>
    </div>
  )
}

export default RideRequests