const API_URL = import.meta.env.VITE_API_URL

let accessToken = null
let onSessionExpired = () => {}
let refreshPromise = null

export function setAccessToken(token) {
  accessToken = token
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler
}

async function send(method, path, body) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = send('POST', '/api/auth/refresh')
      .then((res) => {
        if (!res.ok) return false
        accessToken = res.data.token
        return true
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function request(method, path, body) {
  const res = await send(method, path, body)

  // Expired access token: refresh once, then retry the request one time
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    if (await refreshAccessToken()) {
      return send(method, path, body)
    }
    onSessionExpired()
  }

  return res
}

export const postJson = (path, body) => request('POST', path, body)
export const getJson = (path) => request('GET', path)
export const putJson = (path, body) => request('PUT', path, body)
export const getAccessToken = () => accessToken