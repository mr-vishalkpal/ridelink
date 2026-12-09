import { useState } from 'react'
import { Link } from 'react-router'
import Field from '../components/Field.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { postJson } from '../api.js'
import { PLACES, placeById } from '../places.js'
import { defaultTime } from '../utils/time.js'

const selectClass = 'mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2'

const CONFIG = {
  offer: {
    path: '/api/rides',
    seatsLabel: 'Seats you are offering (1 to 8)',
    priceLabel: 'Price per seat (₹)',
    button: 'Post my ride',
    success: 'Your ride is posted. Riders can now find and book it.',
    seats: '3',
    price: '40',
  },
  need: {
    path: '/api/requests',
    seatsLabel: 'Seats you need (1 to 8)',
    priceLabel: 'Highest price per seat you will pay (₹, optional)',
    button: 'Post my request',
    success: 'Your request is posted. A driver heading your way can accept it.',
    seats: '1',
    price: '',
  },
}

function point(id) {
  const p = placeById(id)
  return { lat: p.lat, lng: p.lng, address: p.name }
}

function messagesFrom(data) {
  if (Array.isArray(data.details) && data.details.length > 0) {
    return data.details.map((d) => d.message)
  }
  return [data.error || 'Something went wrong']
}

function PlaceSelect({ label, name, value, onChange }) {
  return (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <select name={name} value={value} onChange={onChange} className={selectClass}>
        {PLACES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  )
}

function RideForm({ kind }) {
  const cfg = CONFIG[kind]
  const [form, setForm] = useState({
    from: PLACES[0].id,
    to: PLACES[1].id,
    time: defaultTime(),
    seats: cfg.seats,
    price: cfg.price,
  })
  const [errors, setErrors] = useState([])
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setDone(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrors([])
    setDone(false)

    if (form.from === form.to) {
      setErrors(['Choose two different places'])
      return
    }
    const when = new Date(form.time)
    if (Number.isNaN(when.getTime())) {
      setErrors(['Choose a date and time'])
      return
    }
    if (kind === 'offer' && form.price.trim() === '') {
      setErrors(['Enter a price per seat'])
      return
    }

    const body = {
      origin: point(form.from),
      destination: point(form.to),
      departureTime: when.toISOString(),
    }
    if (kind === 'offer') {
      body.seatsTotal = Number(form.seats)
      body.pricePerSeat = Number(form.price)
    } else {
      body.seatsNeeded = Number(form.seats)
      if (form.price.trim() !== '') body.maxPricePerSeat = Number(form.price)
    }

    setLoading(true)
    try {
      const { ok, data } = await postJson(cfg.path, body)
      if (ok) {
        setDone(true)
      } else {
        setErrors(messagesFrom(data))
      }
    } catch {
      setErrors(['Could not reach the server'])
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <PlaceSelect label="From" name="from" value={form.from} onChange={handleChange} />
      <PlaceSelect label="To" name="to" value={form.to} onChange={handleChange} />
      <Field label="Leaving at" name="time" type="datetime-local" value={form.time} onChange={handleChange} />
      <Field label={cfg.seatsLabel} name="seats" type="number" value={form.seats} onChange={handleChange} />
      <Field label={cfg.priceLabel} name="price" type="number" value={form.price} onChange={handleChange} />

      {errors.length > 0 && (
        <ul className="space-y-1 text-sm text-red-600">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      {done && (
        <p className="text-sm text-green-700">
          {cfg.success}{' '}
          <Link to="/my-posts" className="font-medium underline">
            See my posts
          </Link>
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-50"
      >
        {loading ? 'Posting...' : cfg.button}
      </button>
    </form>
  )
}

function PostRide() {
  const { user } = useAuth()
  const modes = user.role === 'both' ? ['offer', 'need'] : user.role === 'driver' ? ['offer'] : ['need']
  const [mode, setMode] = useState(modes[0])

  const titles = { offer: 'Offer a ride', need: 'Request a ride' }
  const hints = {
    offer: 'You are driving and have seats to share. Riders can find and book your ride.',
    need: 'You need a ride. A driver heading your way can accept your request, and you are booked automatically.',
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      {modes.length > 1 && (
        <div className="mb-5 flex gap-2" role="tablist">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                mode === m ? 'bg-brand-700 text-white' : 'border border-gray-300 text-gray-700'
              }`}
            >
              {m === 'offer' ? 'I am offering a ride' : 'I need a ride'}
            </button>
          ))}
        </div>
      )}

      <h1 className="text-2xl font-bold text-brand-800">{titles[mode]}</h1>
      <p className="mt-1 text-sm text-gray-600">{hints[mode]}</p>

      <RideForm key={mode} kind={mode} />
    </div>
  )
}

export default PostRide