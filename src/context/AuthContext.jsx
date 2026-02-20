import { createContext, useContext, useState, useEffect, useRef } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api'
const TOKEN_KEY = 'eld_token'
const USER_KEY = 'eld_user'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => localStorage.getItem(TOKEN_KEY))
  const tokenRef = useRef(token)
  tokenRef.current = token
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem(USER_KEY)
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(!!token)

  const setToken = (t, u) => {
    setTokenState(t)
    setUser(u ?? null)
    tokenRef.current = t
    if (t) {
      localStorage.setItem(TOKEN_KEY, t)
      if (u) localStorage.setItem(USER_KEY, JSON.stringify(u))
    } else {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
  }

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    axios
      .get(`${API}/auth/me/`, { headers: { Authorization: `Token ${token}` } })
      .then(({ data }) => {
        setUser(data)
        localStorage.setItem(USER_KEY, JSON.stringify(data))
      })
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [token])

  const login = async (username, password) => {
    const { data } = await axios.post(`${API}/auth/login/`, { username, password })
    setToken(data.token, { username: data.username, id: data.id, email: data.email })
    return data
  }

  const register = async (username, password, email = '') => {
    const { data } = await axios.post(`${API}/auth/register/`, { username, password, email })
    setToken(data.token, { username: data.username, id: data.id, email: data.email || '' })
    return data
  }

  const logout = async () => {
    try {
      await axios.post(`${API}/auth/logout/`, {}, { headers: { Authorization: `Token ${token}` } })
    } catch (_) {}
    setToken(null)
  }

  const api = axios.create({ baseURL: API })
  api.interceptors.request.use((config) => {
    const t = tokenRef.current
    if (t) config.headers.Authorization = `Token ${t}`
    return config
  })
  api.interceptors.response.use(
    (r) => r,
    (err) => {
      if (err.response?.status === 401) setToken(null)
      return Promise.reject(err)
    }
  )

  return (
    <AuthContext.Provider value={{ token, user, loading, login, register, logout, api, isAuth: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
