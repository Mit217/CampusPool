import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import RideCard from '../components/RideCard'
import EmptyState from '../components/EmptyState'

const select = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

export default function Search() {
  const [locations, setLocations] = useState([])
  const [filters, setFilters] = useState({ origin: '', destination: '', time: '' })
  const [rides, setRides] = useState(null)       // null = loading
  const [error, setError] = useState('')

  useEffect(() => {
    api.locations().then(setLocations).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    let cancelled = false
    setRides(null)
    setError('')
    const params = {
      origin: filters.origin,
      destination: filters.destination,
      time: filters.time ? new Date(filters.time).toISOString() : '',
    }
    api.searchRides(params)
      .then((data) => { if (!cancelled) setRides(data) })
      .catch((e) => { if (!cancelled) { setError(e.message); setRides([]) } })
    return () => { cancelled = true }
  }, [filters])

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })
  const hasFilters = filters.origin || filters.destination || filters.time

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 mb-1">Find a ride</h1>
      <p className="text-sm text-slate-500 mb-4">Same route. Shared ride. Smarter commute.</p>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-3 space-y-2 mb-4">
        <div className="grid grid-cols-2 gap-2">
          <select className={select} value={filters.origin} onChange={set('origin')}>
            <option value="">From: anywhere</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select className={select} value={filters.destination} onChange={set('destination')}>
            <option value="">To: anywhere</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <input type="datetime-local" className={select} value={filters.time} onChange={set('time')} />
          {hasFilters && (
            <button onClick={() => setFilters({ origin: '', destination: '', time: '' })}
              className="px-3 text-sm text-slate-500 hover:text-slate-800">Clear</button>
          )}
        </div>
        {filters.time && <p className="text-xs text-slate-400">Showing rides within 1 hour of this time</p>}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{error}</p>}

      {rides === null && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-slate-200 rounded-2xl animate-pulse" />)}
        </div>
      )}

      {rides && rides.length === 0 && !error && (
        <EmptyState icon="🛣️" title="No rides match yet"
          hint={hasFilters ? 'Try clearing a filter.' : 'Be the first to offer one.'}>
          <Link to="/create" className="inline-block bg-emerald-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl">
            Create a ride
          </Link>
        </EmptyState>
      )}

      {rides && rides.length > 0 && (
        <div className="space-y-3">{rides.map((r) => <RideCard key={r.id} ride={r} />)}</div>
      )}
    </div>
  )
}