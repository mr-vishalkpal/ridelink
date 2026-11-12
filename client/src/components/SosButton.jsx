import { useEffect, useRef, useState } from 'react'
import { getJson, postJson, putJson } from '../api.js'

const SEND_EVERY_MS = 10_000

function SosButton({ rideId }) {
  const [alert, setAlert] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const lastSent = useRef(0)
  const alertId = alert?.id

  // If an alert is already active (for example after a page refresh), pick it up again
  useEffect(() => {
    let cancelled = false

    async function resume() {
      try {
        const { ok, data } = await getJson('/api/sos/active')
        if (!cancelled && ok && data && String(data.rideId) === String(rideId)) {
          setAlert({ id: data.id, linkToken: data.linkToken })
        }
      } catch {
        // not critical: the button still works
      }
    }

    resume()
    return () => {
      cancelled = true
    }
  }, [rideId])

  // While an alert is active, keep sending the device's location
  useEffect(() => {
    if (!alertId || !('geolocation' in navigator)) return undefined

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now()
        if (now - lastSent.current < SEND_EVERY_MS) return
        lastSent.current = now
        putJson(`/api/sos/${alertId}/location`, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }).catch(() => {})
      },
      () =>
        setNotice(
          'Location is blocked or unavailable. Allow location access so your contacts can see where you are.'
        ),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    )

    return () => {
      navigator.geolocation.clearWatch(watchId)
      lastSent.current = 0
    }
  }, [alertId])

  async function trigger() {
    if (!window.confirm('Send an SOS alert for this ride?')) return

    setBusy(true)
    setError('')
    setNotice('')

    try {
      // The alert goes out immediately. The location follows once the phone has a fix.
      const { ok, data } = await postJson('/api/sos/trigger', { rideId })
      if (ok) {
        setAlert({ id: data.id, linkToken: data.linkToken })
      } else {
        setError(data.error || 'Could not send the alert. Call 112 now.')
      }
    } catch {
      setError('Could not reach the server. Call 112 now.')
    } finally {
      setBusy(false)
    }
  }

  async function endAlert() {
    setError('')
    try {
      const { ok, data } = await putJson(`/api/sos/${alertId}/resolve`)
      if (ok) {
        setAlert(null)
        setNotice('')
      } else {
        setError(data.error || 'Could not end the alert')
      }
    } catch {
      setError('Could not reach the server')
    }
  }

  const link = alert ? `${window.location.origin}/sos/track/${alert.linkToken}` : ''

  async function share() {
    const text = `I need help. Follow my live location here: ${link}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'RideLink SOS', text })
      } else {
        await navigator.clipboard.writeText(text)
        setNotice('Link copied. Paste it into a message to someone you trust.')
      }
    } catch {
      // sharing was cancelled
    }
  }

  if (!alert) {
    return (
      <div className="mt-4 border-t border-gray-100 pt-4">
        <button
          onClick={trigger}
          disabled={busy}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? 'Sending...' : 'SOS'}
        </button>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    )
  }

  return (
    <div className="mt-4 rounded-md border border-red-300 bg-red-50 p-4">
      <p className="font-bold text-red-700">SOS is active</p>
      <p className="mt-1 text-sm text-red-800">
        Your live location is visible to anyone who has your link. RideLink does not contact the
        police for you: call 112 for emergency help.
      </p>

      {!('geolocation' in navigator) && (
        <p className="mt-2 text-sm text-red-800">This device cannot share its location.</p>
      )}
      {notice && <p className="mt-2 text-sm text-red-800">{notice}</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href="tel:112"
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-bold text-white"
        >
          Call 112
        </a>
        <button
          onClick={share}
          className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700"
        >
          Share my live link
        </button>
        <button
          onClick={endAlert}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700"
        >
          I&apos;m safe
        </button>
      </div>
    </div>
  )
}

export default SosButton