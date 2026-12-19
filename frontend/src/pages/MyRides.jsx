import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import { formatTime } from '../helpers'

function CreatedRide({ ride, onChange }) {
  const toast = useToast()
  const [requests, setRequests] = useState([])
  const [cost, setCost] = useState(ride.total_cost ?? '')
  const [busy, setBusy] = useState(false)
  const isCab = ride.ride_type === 'shared_cab'
  const active = ride.status !== 'cancelled'

  const loadRequests = useCallback(() => {
    api.rideRequests(ride.id).then(setRequests).catch(() => {})
  }, [ride.id])

  useEffect(() => {
    loadRequests()
    const t = setInterval(loadRequests, 8000)
    return () => clearInterval(t)
  }, [loadRequests])

  async function run(fn, okMsg) {
    setBusy(true)
    try {
      await fn()
      if (okMsg) toast(okMsg)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
      loadRequests()
      onChange()
    }
  }

  const pending = requests.filter((r) => r.status === 'pending')
  const accepted = requests.filter((r) => r.status === 'accepted')

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
      <Link to={`/rides/${ride.id}`} className="block">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-slate-500">{isCab ? '🚕 Shared cab' : '🚗 Own vehicle'}</span>
          <StatusBadge status={ride.status} />
        </div>
        <p className="font-semibold text-slate-900">{ride.origin.name} → {ride.destination.name}</p>
        <p className="text-sm text-slate-500">🕔 {formatTime(ride.depart_at)}</p>
        <p className="text-sm text-slate-700 mt-1">
          💺 <b>{ride.seats_available}/{ride.total_seats}</b> left ·{' '}
          <span className="text-emerald-700 font-semibold">
            {ride.per_head != null ? `₹${ride.per_head} / person` : 'Fare TBD'}
          </span>
        </p>
      </Link>

      {active && (
        <div className="mt-3 flex gap-2">
          <input type="number" min="0" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            placeholder={isCab ? 'Actual cab fare (₹)' : 'Fuel cost (₹)'}
            value={cost} onChange={(e) => setCost(e.target.value)} />
          <button disabled={busy || cost === ''}
            onClick={() => run(() => api.setCost(ride.id, Number(cost)), 'Fare updated')}
            className="px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50">
            Save
          </button>
        </div>
      )}

      {pending.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-slate-900 mb-2">Join requests ({pending.length})</p>
          <div className="space-y-2">
            {pending.map((r) => (
              <div key={r.id} className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                <p className="font-medium text-slate-900">{r.passenger.name}</p>
                <p className="text-xs text-slate-600">Pickup: {r.pickup} · Drop: {r.dropoff}</p>
                <div className="flex gap-2 mt-2">
                  <button disabled={busy}
                    onClick={() => run(() => api.acceptRequest(r.id), `${r.passenger.name} accepted`)}
                    className="flex-1 bg-emerald-600 text-white text-sm font-semibold py-2 rounded-lg disabled:opacity-50">
                    Accept
                  </button>
                  <button disabled={busy}
                    onClick={() => run(() => api.rejectRequest(r.id), 'Request declined')}
                    className="flex-1 border border-slate-300 text-slate-700 text-sm font-semibold py-2 rounded-lg disabled:opacity-50">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {accepted.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-slate-900 mb-2">Confirmed passengers</p>
          {accepted.map((r) => (
            <p key={r.id} className="text-sm text-slate-700">
              ✅ {r.passenger.name} · {r.pickup} → {r.dropoff}
              {r.passenger.phone && <> · 📞 <a className="underline" href={`tel:${r.passenger.phone}`}>{r.passenger.phone}</a></>}
            </p>
          ))}
        </div>
      )}

      {active && (
        <button disabled={busy}
          onClick={() => { if (window.confirm('Cancel this ride? Passengers will be notified.')) run(() => api.cancelRide(ride.id), 'Ride cancelled') }}
          className="mt-4 text-sm text-red-600 disabled:opacity-50">
          Cancel ride
        </button>
      )}
    </div>
  )
}

export default function MyRides() {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('created')
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.myRides().then(setData).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 8000)
    return () => clearInterval(t)
  }, [load])

  if (error) return <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
  if (!data) return <div className="h-40 bg-slate-200 rounded-2xl animate-pulse" />

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 mb-3">My rides</h1>

      <div className="flex bg-slate-200 rounded-xl p-1 mb-4">
        {[['created', `Offered (${data.created.length})`], ['joined', `Joined (${data.joined.length})`]].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              tab === k ? 'bg-white shadow text-slate-900' : 'text-slate-600'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'created' && (
        data.created.length === 0
          ? <EmptyState icon="🚗" title="You haven't offered a ride yet" hint="Going somewhere? Share the cost.">
              <Link to="/create" className="inline-block bg-emerald-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl">Create a ride</Link>
            </EmptyState>
          : <div className="space-y-3">
              {data.created.map((r) => <CreatedRide key={r.id} ride={r} onChange={load} />)}
            </div>
      )}

      {tab === 'joined' && (
        data.joined.length === 0
          ? <EmptyState icon="🙋" title="No join requests yet" hint="Find a ride and send a request.">
              <Link to="/" className="inline-block bg-emerald-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl">Find a ride</Link>
            </EmptyState>
          : <div className="space-y-3">
              {data.joined.map((j) => (
                <Link key={j.request_id} to={`/rides/${j.ride.id}`}
                  className="block bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500">by {j.ride.creator.name}</span>
                    <StatusBadge status={j.status} />
                  </div>
                  <p className="font-semibold text-slate-900">{j.ride.origin.name} → {j.ride.destination.name}</p>
                  <p className="text-sm text-slate-500">🕔 {formatTime(j.ride.depart_at)}</p>
                  <p className="text-xs text-slate-500 mt-1">Your stops: {j.pickup} → {j.dropoff}</p>
                  {j.status === 'accepted' && j.ride.per_head != null && (
                    <p className="text-sm font-semibold text-emerald-700 mt-1">You pay ₹{j.ride.per_head}</p>
                  )}
                </Link>
              ))}
            </div>
      )}
    </div>
  )
}