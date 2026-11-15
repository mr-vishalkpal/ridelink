import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { getJson } from '../api.js'

function SosTrack() {
  const { token } = useParams()
  const [state, setState] = useState('loading')
  const [info, setInfo] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const { ok, status, data } = await getJson(`/api/sos/track/${token}`)
        if (cancelled) return
        if (ok) {
          setInfo(data)
          setState('ok')
        } else {
          setState(status === 404 ? 'invalid' : 'error')
        }
      } catch {
        if (!cancelled) setState('error')
      }
    }

    load()
    const timer = setInterval(load, 10000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [token])

  const location = info?.location
  const osmUrl = location
    ? `https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=17/${location.lat}/${location.lng}`
    : null

  return (
    <div className="mx-auto max-w-md">
      {state === 'loading' && <p className="text-gray-600">Loading...</p>}

      {state === 'invalid' && (
        <p className="text-gray-700">This link is not valid, or it has expired.</p>
      )}

      {state === 'error' && (
        <p className="text-red-600">Could not load this alert. Check your connection.</p>
      )}

      {state === 'ok' && info.status === 'resolved' && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="font-bold text-green-800">This alert has ended</p>
          <p className="mt-1 text-sm text-green-800">
            The person has marked themselves safe. Their location is no longer shared.
          </p>
        </div>
      )}

      {state === 'ok' && info.status === 'active' && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4">
          <p className="text-lg font-bold text-red-700">{info.name} started an SOS alert</p>
          <p className="mt-1 text-sm text-red-800">
            If you think they are in danger, call 112 now. This page updates every 10 seconds.
          </p>

          {location ? (
            <div className="mt-3 text-sm text-gray-900">
              <p>
                Last location: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
              </p>
              <p className="mt-1 text-gray-600">
                Updated{' '}
                {new Date(info.updatedAt).toLocaleTimeString('en-IN', { timeStyle: 'medium' })}
              </p>
              <a
                href={osmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block rounded-md bg-brand-700 px-3 py-1.5 font-medium text-white"
              >
                Open in OpenStreetMap
              </a>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-700">
              Waiting for their phone to send a location...
            </p>
          )}

          <a
            href="tel:112"
            className="mt-4 inline-block rounded-md bg-red-600 px-3 py-1.5 text-sm font-bold text-white"
          >
            Call 112
          </a>
        </div>
      )}
    </div>
  )
}

export default SosTrack