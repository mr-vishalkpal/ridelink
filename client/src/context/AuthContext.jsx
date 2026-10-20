import { createContext, useContext, useEffect, useState } from 'react'
import { getJson, postJson } from '../api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On first load, try to restore the session from the refresh cookie
  useEffect(() => {
    async function restoreSession() {
      try {
        const refresh = await postJson('/api/auth/refresh')
        if (refresh.ok) {
          const me = await getJson('/api/users/me', refresh.data.token)
          if (me.ok) {
            setToken(refresh.data.token)
            setUser(me.data)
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
      const me = await getJson('/api/users/me', data.token)
      setToken(data.token)
      setUser(me.ok ? me.data : data.user)
    }
    return { ok, data }
  }

  async function logout() {
    await postJson('/api/auth/logout')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}