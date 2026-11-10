import { createContext, useContext, useEffect, useState } from 'react'
import { getJson, postJson, setAccessToken, setSessionExpiredHandler } from '../api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // If a refresh ever fails mid-session, log the user out locally
    setSessionExpiredHandler(() => {
      setAccessToken(null)
      setUser(null)
    })

    // On first load, try to restore the session from the refresh cookie
    async function restoreSession() {
      try {
        const refresh = await postJson('/api/auth/refresh')
        if (refresh.ok) {
          setAccessToken(refresh.data.token)
          const me = await getJson('/api/users/me')
          if (me.ok) {
            setUser(me.data)
          } else {
            setAccessToken(null)
          }
        }
      } catch {
        // server unreachable: stay logged out
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  async function login(email, password) {
    const { ok, data } = await postJson('/api/auth/login', { email, password })
    if (ok) {
      setAccessToken(data.token)
      const me = await getJson('/api/users/me')
      setUser(me.ok ? me.data : data.user)
    }
    return { ok, data }
  }

  async function logout() {
    await postJson('/api/auth/logout')
    setAccessToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
  )
}
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}