import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import OptionalImage from '../components/OptionalImage.jsx'
import { PLACES, placeById } from '../places.js'
import { defaultTime } from '../utils/time.js'

// Shortcuts to common searches. Later these can come from real ride data.
const POPULAR_ROUTES = [
  { from: 'hazratganj', to: 'charbagh' },
  { from: 'gomti-nagar', to: 'alambagh' },
  { from: 'aliganj', to: 'amausi' },
]

const STEPS = [
  { title: 'Enter your route', text: 'Tell us where you are going and when you want to leave.' },
  { title: 'Browse rides', text: 'See drivers heading your way, closest matches first.' },
  { title: 'Book your seat', text: 'Reserve in one click. The fare is fixed when you book.' },
  { title: 'Travel together', text: 'Chat with your driver, split the cost, then rate each other.' },
]

const SAFETY_FEATURES = [
  {
    title: 'Chat inside the app',
    text: 'Message your driver or fellow riders without sharing your phone number.',
  },
  {
    title: 'Ratings and reviews',
    text: 'Riders and drivers rate each other after every completed ride.',
  },
  {
    title: 'Your data is protected',
    text: 'Passwords are hashed and phone numbers are encrypted before they are stored.',
  },
]

const labelClass = 'block text-xs font-medium text-brand-100'
const fieldClass = 'mt-1 w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-gray-900'

function SearchBar() {
  const navigate = useNavigate()
  const [form, setForm] = useState(() => ({
    from: PLACES[0].id,
    to: PLACES[1].id,
    time: defaultTime(),
    seats: '1',
  }))

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    navigate(`/rides?${new URLSearchParams(form)}`)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-4 rounded-xl bg-brand-800 p-5 shadow-xl sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.3fr_0.7fr_auto] lg:items-end"
    >
      <label className={labelClass}>
        Leaving from
        <select name="from" value={form.from} onChange={handleChange} className={fieldClass}>
          {PLACES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Going to
        <select name="to" value={form.to} onChange={handleChange} className={fieldClass}>
          {PLACES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Date and time
        <input
          type="datetime-local"
          name="time"
          value={form.time}
          onChange={handleChange}
          className={fieldClass}
        />
      </label>

      <label className={labelClass}>
        Seats
        <select name="seats" value={form.seats} onChange={handleChange} className={fieldClass}>
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="rounded-md bg-accent-600 px-6 py-2 text-sm font-bold uppercase tracking-wide text-white hover:bg-accent-500 sm:col-span-2 lg:col-span-1"
      >
        Search rides
      </button>
    </form>
  )
}

function Home() {
  return (
    <>
      {/* Hero. To add a photo, put it at client/public/images/hero.jpg */}
      <section className="relative isolate overflow-hidden bg-linear-to-br from-brand-900 via-brand-800 to-brand-600">
        <OptionalImage
          src="/images/hero.jpg"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-brand-900/50" />

        <div className="mx-auto max-w-6xl px-4 pb-28 pt-16 md:pt-24">
          <h1 className="max-w-xl text-4xl font-bold text-white md:text-5xl">
            Going the same way? Share the ride!
          </h1>
          <p className="mt-4 max-w-lg text-lg text-brand-100">
            Find travel companions, split the cost and cut the traffic. Your journey starts here.
          </p>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-16 max-w-6xl px-4">
        <SearchBar />
      </div>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold text-brand-800">Popular routes</h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {POPULAR_ROUTES.map(({ from, to }) => (
            <article
              key={`${from}-${to}`}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <p className="text-lg font-semibold text-gray-900">
                {placeById(from).name} → {placeById(to).name}
              </p>
              <p className="mt-1 text-sm text-gray-600">See rides on this route</p>
              <Link
                to={`/rides?from=${from}&to=${to}`}
                className="mt-4 inline-block rounded-md bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
              >
                View rides
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-bold text-brand-800">How RideLink works</h2>

          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-500/15 text-lg font-bold text-accent-600">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-gray-900">{step.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="safety" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-2xl font-bold text-brand-800">Built with safety in mind</h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {SAFETY_FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{f.text}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-sm text-gray-600">
          <span className="mr-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-800">
            Coming soon
          </span>
          SOS alerts with live location sharing, and phone and selfie verification. In an
          emergency, always call{' '}
          <a href="tel:112" className="font-semibold text-brand-700 underline">
            112
          </a>
          .
        </p>
      </section>
    </>
  )
}

export default Home