import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { AuthProvider, useAuth } from './context/AuthContext'
import './App.css'

function FitBounds({ waypoints }) {
  const map = useMap()
  if (!waypoints?.length) return null
  const bounds = L.latLngBounds(waypoints.map((w) => [w.lat, w.lon]))
  map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 })
  return null
}

const markerIcons = {
  Current: L.divIcon({
    className: 'custom-marker marker-current',
    html: '<span aria-hidden="true">●</span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
  Pickup: L.divIcon({
    className: 'custom-marker marker-pickup',
    html: '<span aria-hidden="true">●</span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
  Dropoff: L.divIcon({
    className: 'custom-marker marker-dropoff',
    html: '<span aria-hidden="true">●</span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  }),
}

function RouteMap({ route }) {
  if (!route?.waypoints?.length)
    return <div className="map-placeholder">Plan a trip to see the route.</div>
  const leg1Pos = route.leg1?.geometry?.coordinates?.map((c) => [c[1], c[0]])
  const leg2Pos = route.leg2?.geometry?.coordinates?.map((c) => [c[1], c[0]])
  const center = route.waypoints[1] ? [route.waypoints[1].lat, route.waypoints[1].lon] : [39, -98]
  return (
    <div className="map-wrap">
      <MapContainer center={center} zoom={3} style={{ height: '100%', minHeight: '360px', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds waypoints={route.waypoints} />
        {leg1Pos?.length > 0 && <Polyline positions={leg1Pos} color="var(--primary)" weight={4} opacity={0.9} />}
        {leg2Pos?.length > 0 && <Polyline positions={leg2Pos} color="var(--success)" weight={4} opacity={0.9} />}
        {route.waypoints.map((wp, i) => (
          <Marker key={i} position={[wp.lat, wp.lon]} icon={markerIcons[wp.label] || markerIcons.Current}>
            <Popup>
              <strong>{wp.label}</strong>
              {wp.label === 'Current' && ' (start)'}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {route.leg1 && (
        <p className="map-summary">
          <span className="map-legend map-legend-current">● Current</span>
          <span className="map-legend map-legend-pickup">● Pickup</span>
          <span className="map-legend map-legend-dropoff">● Dropoff</span>
          — Current→Pickup: {route.leg1.distance_miles} mi · Pickup→Dropoff: {route.leg2?.distance_miles} mi
        </p>
      )}
    </div>
  )
}

const HOURS = [...Array(24)].map((_, i) => i)

function DailyLogsAccordion({ logs, carrierName, mainOffice, homeTerminal, vehicleInfo }) {
  const [openIndex, setOpenIndex] = useState(0)
  return (
    <div className="logs-accordion">
      {logs.map((log, i) => (
        <div key={log.date} className="log-accordion-item">
          <button
            type="button"
            className={`log-accordion-head ${openIndex === i ? 'open' : ''}`}
            onClick={() => setOpenIndex(openIndex === i ? -1 : i)}
          >
            <span>Day {i + 1}: {log.date}</span>
            <span className="log-accordion-summary">
              {log.on_duty_today}h on duty · {log.total_hours?.driving ?? 0}h driving
            </span>
          </button>
          {openIndex === i && (
            <div className="log-accordion-body">
              <DailyLogSheet
                log={log}
                carrierName={carrierName}
                mainOffice={mainOffice}
                homeTerminal={homeTerminal}
                vehicleInfo={vehicleInfo}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function DailyLogSheet({ log, carrierName, mainOffice, homeTerminal, vehicleInfo }) {
  const slots = log.slots || []
  const th = log.total_hours || {}
  return (
    <div className="log-sheet">
      <header className="log-header">
        <h3>Driver's Daily Log (24h)</h3>
        <div className="log-date">
          <span><input readOnly value={log.month} /> mo</span>
          <span><input readOnly value={log.day} /> day</span>
          <span><input readOnly value={log.year} /> yr</span>
        </div>
      </header>
      <div className="log-meta">
        <div><label>Miles today</label><input readOnly value={log.miles_driving_today ?? '—'} /></div>
        <div className="wide"><label>Carrier</label><input readOnly value={carrierName || '—'} /></div>
        <div className="wide"><label>Vehicle</label><input readOnly value={vehicleInfo || '—'} /></div>
      </div>
      <div className="log-grid-wrap">
        <table className="log-grid">
          <thead>
            <tr>
              <th></th>
              {HOURS.map((h) => (
                <th key={h} colSpan={4}>{h === 0 ? '12' : h === 12 ? 'N' : h > 12 ? h - 12 : h}</th>
              ))}
              <th>Hrs</th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: 'Off Duty', row: 1 },
              { label: 'Sleeper', row: 2 },
              { label: 'Driving', row: 3 },
              { label: 'On Duty', row: 4 },
            ].map(({ label, row }) => (
              <tr key={row}>
                <td className="row-label">{label}</td>
                {HOURS.flatMap((h) =>
                  [0, 1, 2, 3].map((q) => {
                    const slotIndex = h * 4 + q
                    return <td key={slotIndex} className={slots[slotIndex] === row ? `fill row-${row}` : ''} />
                  })
                )}
                <td className="total-cell">
                  {row === 1 && th.off_duty}
                  {row === 2 && th.sleeper_berth}
                  {row === 3 && th.driving}
                  {row === 4 && th.on_duty}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="log-recap">
        <p>On duty today: <strong>{log.on_duty_today}</strong> h</p>
        <p>70hr/8day — Last 7 days: <strong>{log.recap_70?.total_7_days_hrs ?? '—'}</strong> · Available: <strong>{log.recap_70?.available_tomorrow_hrs ?? '—'}</strong></p>
      </div>
    </div>
  )
}

function LoginScreen({ onRegister }) {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen auth-screen">
      <div className="auth-card">
        <h1>Transport ELD</h1>
        <p className="auth-sub">Sign in to plan trips and view logs</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          {error && <div className="error-msg">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <button type="button" className="btn btn-ghost" onClick={onRegister}>
          Create account
        </button>
      </div>
    </div>
  )
}

function RegisterScreen({ onLogin }) {
  const { register } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(username, password, email)
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen auth-screen">
      <div className="auth-card">
        <h1>Create account</h1>
        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
          {error && <div className="error-msg">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating…' : 'Create account'}
          </button>
        </form>
        <button type="button" className="btn btn-ghost" onClick={onLogin}>
          Already have an account? Sign in
        </button>
      </div>
    </div>
  )
}

function TripForm({ onSubmit, loading }) {
  const [form, setForm] = useState({
    current_location: '',
    pickup_location: '',
    dropoff_location: '',
    current_cycle_used_hrs: 0,
    carrier_name: '',
    main_office_address: '',
    home_terminal_address: '',
    vehicle_info: '',
  })

  return (
    <form className="trip-form card" onSubmit={(e) => { e.preventDefault(); onSubmit(form) }}>
      <h2 className="card-title">New trip</h2>
      <label>Current location *</label>
      <input
        required
        value={form.current_location}
        onChange={(e) => setForm((f) => ({ ...f, current_location: e.target.value }))}
        placeholder="e.g. Chicago, IL"
      />
      <label>Pickup *</label>
      <input
        required
        value={form.pickup_location}
        onChange={(e) => setForm((f) => ({ ...f, pickup_location: e.target.value }))}
        placeholder="e.g. Dallas, TX"
      />
      <label>Dropoff *</label>
      <input
        required
        value={form.dropoff_location}
        onChange={(e) => setForm((f) => ({ ...f, dropoff_location: e.target.value }))}
        placeholder="e.g. Phoenix, AZ"
      />
      <label>Cycle used (hrs, 70/8)</label>
      <input
        type="number"
        min={0}
        step={0.5}
        value={form.current_cycle_used_hrs}
        onChange={(e) => setForm((f) => ({ ...f, current_cycle_used_hrs: +e.target.value || 0 }))}
      />
      <details className="details-opt">
        <summary>Carrier & vehicle (optional)</summary>
        <input value={form.carrier_name} onChange={(e) => setForm((f) => ({ ...f, carrier_name: e.target.value }))} placeholder="Carrier name" />
        <input value={form.main_office_address} onChange={(e) => setForm((f) => ({ ...f, main_office_address: e.target.value }))} placeholder="Main office" />
        <input value={form.home_terminal_address} onChange={(e) => setForm((f) => ({ ...f, home_terminal_address: e.target.value }))} placeholder="Home terminal" />
        <input value={form.vehicle_info} onChange={(e) => setForm((f) => ({ ...f, vehicle_info: e.target.value }))} placeholder="Vehicle / trailer" />
      </details>
      <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
        {loading ? 'Planning…' : 'Plan trip & logs'}
      </button>
    </form>
  )
}

function PlanScreen() {
  const { api } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleSubmit = async (form) => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const { data } = await api.post('/plan/', form)
      setResult(data)
    } catch (err) {
      const d = err.response?.data
      const msg = typeof d?.error === 'string' ? d.error : (d && typeof d === 'object' ? Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join('; ') : err.message || 'Request failed')
      const hint = (err.code === 'ERR_NETWORK' || err.message?.includes('Network')) ? ' Check backend is running.' : ''
      setError(msg + hint)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen content plan-page">
      <div className="plan-layout">
        <div className="plan-top-row">
          <aside className="plan-sidebar">
            <TripForm onSubmit={handleSubmit} loading={loading} />
            {error && <div className="error">{error}</div>}
          </aside>
          <div className="plan-map-wrap">
            {result ? (
              <section className="section card card-fill">
                <h2 className="card-title">Route</h2>
                <RouteMap route={result.route} />
              </section>
            ) : (
              <div className="empty-state card-fill">
                <div className="empty-icon">🗺️</div>
                <p>Enter trip details and click <strong>Plan trip & logs</strong> to see your route.</p>
              </div>
            )}
          </div>
        </div>
        {result && result.daily_logs?.length > 0 && (
          <section className="plan-logs-section">
            <h2 className="card-title">Daily logs</h2>
            <p className="logs-description">
              One log per day for this trip. Each shows Off Duty, Sleeper, Driving, and On Duty (70hr/8day HOS recap).
            </p>
            <p className="summary">{result.summary?.total_distance_miles} mi total · ~{result.summary?.drive_to_pickup_hrs?.toFixed(1)}h to pickup, ~{result.summary?.drive_to_dropoff_hrs?.toFixed(1)}h to dropoff</p>
            <DailyLogsAccordion
              logs={result.daily_logs}
              carrierName={result.carrier_name}
              mainOffice={result.main_office_address}
              homeTerminal={result.home_terminal_address}
              vehicleInfo={result.vehicle_info}
            />
          </section>
        )}
      </div>
    </div>
  )
}

function TripsScreen() {
  const { api } = useAuth()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = () => {
    setLoading(true)
    setError(null)
    api.get('/trips/').then(({ data }) => setTrips(data)).catch(() => setError('Could not load trips')).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  return (
    <div className="screen content">
      <div className="page-head">
        <h2 className="page-title">My trips</h2>
        <button type="button" className="btn btn-ghost small" onClick={load} disabled={loading}>
          {loading ? '…' : 'Refresh'}
        </button>
      </div>
      {loading && !trips.length && <p className="muted">Loading…</p>}
      {error && <div className="error">{error}</div>}
      {!loading && trips.length === 0 && !error && <p className="muted">No trips yet. Plan one from the Plan tab.</p>}
      <ul className="trip-list">
        {trips.map((t) => (
          <li key={t.id} className="trip-item card">
            <strong>{t.pickup_location} → {t.dropoff_location}</strong>
            <span className="muted">From {t.current_location} · {t.current_cycle_used_hrs}h cycle · {new Date(t.created_at).toLocaleDateString()}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AccountScreen() {
  const { user, logout } = useAuth()
  return (
    <div className="screen content">
      <h2 className="page-title">Account</h2>
      <div className="card account-card">
        <p><strong>{user?.username}</strong></p>
        {user?.email && <p className="muted">{user.email}</p>}
        <button type="button" className="btn btn-outline btn-block" onClick={logout}>
          Sign out
        </button>
      </div>
    </div>
  )
}

function TopNav({ tab, setTab, user, logout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) {
      document.addEventListener('click', close)
      return () => document.removeEventListener('click', close)
    }
  }, [open])

  return (
    <header className="top-nav">
      <div className="nav-inner">
        <a href="#" className="logo" onClick={(e) => { e.preventDefault(); setTab('plan') }}>
          <span className="logo-icon">◈</span>
          Transport ELD
        </a>
        <nav className="nav-links" role="navigation">
          <button type="button" className={tab === 'plan' ? 'active' : ''} onClick={() => setTab('plan')}>Plan trip</button>
          <button type="button" className={tab === 'trips' ? 'active' : ''} onClick={() => setTab('trips')}>My trips</button>
          <div className="nav-user-wrap" ref={ref}>
            <button
              type="button"
              className={`nav-user-btn ${tab === 'account' ? 'active' : ''} ${open ? 'open' : ''}`}
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-haspopup="true"
            >
              {user?.username}
            </button>
            {open && (
              <div className="nav-dropdown">
                <button type="button" onClick={() => { logout(); setOpen(false) }}>Log out</button>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}

function AppInner() {
  const { isAuth, loading, user, logout } = useAuth()
  const [authMode, setAuthMode] = useState('login')
  const [tab, setTab] = useState('plan')

  if (loading) {
    return (
      <div className="screen splash">
        <div className="splash-inner">
          <span className="logo-icon">◈</span>
          Transport ELD
        </div>
      </div>
    )
  }

  if (!isAuth) {
    return authMode === 'login' ? (
      <LoginScreen onRegister={() => setAuthMode('register')} />
    ) : (
      <RegisterScreen onLogin={() => setAuthMode('login')} />
    )
  }

  return (
    <div className="app">
      <TopNav tab={tab} setTab={setTab} user={user} logout={logout} />
      <main className="main">
        {tab === 'plan' && <PlanScreen />}
        {tab === 'trips' && <TripsScreen />}
        {tab === 'account' && <AccountScreen />}
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  )
}
