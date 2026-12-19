import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import StatusBadge from '../components/StatusBadge'
import { useToast } from '../components/Toast'
import { formatTime } from '../helpers'

const select = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

export default function RideDetail() {
  const { id } = useParams()
  const toast = useToast()
  const [ride, setRide] = useState(null)
  const [locations, setLocations] = useState([])
  const [pickup, setPickup] = useState('')
  const [dropoff, setDropoff] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [r, l] = await Promise.all([api.getRide(id), api.locations()])
      setRide(r)
      setLocations(l)
      setPickup((p) => p || String(r.origin.id))
      setDropoff((d) => d || String(r.destination.id))
    } catch (e) {
      setError(e.message)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  async function join() {
    setBusy(true)
    try {
      await api.joinRide(id, { pickup_id: Number(pickup), dropoff_id: Number(dropoff) })
      toast('Request sent! The driver has been notified.')
      await load()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function cancelMyRequest() {
    setBusy(true)
    try {
      await api.cancelRequest(ride.my_request.id)
      toast('Request cancelled')
      await load()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-3">{error}</p>
        <Link to="/" className="text-emerald-700 font-medium">← Back to rides</Link>
      </div>
    )
  }
  if (!ride) return <div className="h-64 bg-slate-200 rounded-2xl animate-pulse" />

  const isCab = ride.ride_type === 'shared_cab'
  const mine = ride.my_request
  const passengers = ride.total_seats - ride.seats_available
  const showJoinPrice = !ride.is_mine && mine?.status !== 'accepted' && ride.per_head_if_join != null
  const price = showJoinPrice ? ride.per_head_if_join : ride.per_head
  const sharers = passengers + 1 + (showJoinPrice ? 1 : 0)
  const canJoin = !ride.is_mine && ride.status === 'open' && ride.seats_available > 0
                  && (!mine || mine.status === 'cancelled')

  return (
    <div className="space-y-4">
      <Link to="/" className="text-sm text-slate-500">← Back</Link>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
            isCab ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'}`}>
            {isCab ? '🚕 Shared cab' : '🚗 Own vehicle'}
          </span>
          <StatusBadge status={ride.status} />
        </div>

        <h1 className="text-lg font-bold text-slate-900 leading-snug">
          {ride.origin.name} <span className="text-slate-400">→</span> {ride.destination.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">🕔 {formatTime(ride.depart_at)}</p>

        <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
          <div className="bg-slate-50 rounded-xl p-3">
            <dt className="text-slate-500">{isCab ? 'Booked by' : 'Driver'}</dt>
            <dd className="font-semibold text-slate-900">{ride.creator.name}</dd>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <dt className="text-slate-500">Seats left</dt>
            <dd className="font-semibold text-slate-900">{ride.seats_available} of {ride.total_seats}</dd>
          </div>
        </dl>

        {ride.creator.phone && (
          <p className="text-sm mt-3 text-slate-700">📞 <a className="underline" href={`tel:${ride.creator.phone}`}>{ride.creator.phone}</a></p>
        )}
        {ride.notes && <p className="text-sm text-slate-600 mt-3 italic">“{ride.notes}”</p>}
      </div>

      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
        <p className="text-sm text-emerald-900 font-medium">Fare split</p>
        {ride.total_cost == null ? (
          <p className="text-sm text-emerald-800 mt-1">
            {isCab ? 'The fare will be added once the cab is booked.' : 'The driver has not set a cost yet.'}
          </p>
        ) : (
        <>
            <p className="text-3xl font-bold text-emerald-800 mt-1">₹{price}
                <span className="text-base font-medium">{showJoinPrice ? ' if you join' : ' per person'}</span></p>
            <p className="text-xs text-emerald-800 mt-1">
                Total ₹{ride.total_cost} shared by {sharers} {sharers === 1 ? 'person' : 'people'}
                {showJoinPrice ? ' (driver and you included)' : ' (driver included)'}.
                It drops further as more passengers join.
            </p>
        </>
        )}
      </div>

      {ride.is_mine && (
        <div className="bg-violet-50 border border-violet-100 rounded-2xl p-4 text-sm text-violet-900">
          This is your ride. Incoming requests will appear in <b>My rides</b>.
        </div>
      )}

      {mine && mine.status !== 'cancelled' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-900">Your request</p>
            <StatusBadge status={mine.status} />
          </div>
          {mine.status === 'pending' && <p className="text-sm text-slate-500 mt-2">Waiting for the driver to respond.</p>}
          {mine.status === 'accepted' && <p className="text-sm text-slate-500 mt-2">You're in! Contact details are shown above.</p>}
          {mine.status === 'rejected' && <p className="text-sm text-slate-500 mt-2">The driver couldn't take this request. Try another ride.</p>}
          {(mine.status === 'pending' || mine.status === 'accepted') && (
            <button onClick={cancelMyRequest} disabled={busy}
              className="mt-3 w-full border border-red-200 text-red-600 font-medium py-2.5 rounded-xl disabled:opacity-50">
              {busy ? 'Please wait…' : 'Cancel my request'}
            </button>
          )}
        </div>
      )}

      {canJoin && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
          <p className="font-semibold text-slate-900">Request to join</p>
          <label className="block text-sm text-slate-600">Pickup point
            <select className={`${select} mt-1`} value={pickup} onChange={(e) => setPickup(e.target.value)}>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <label className="block text-sm text-slate-600">Drop-off point
            <select className={`${select} mt-1`} value={dropoff} onChange={(e) => setDropoff(e.target.value)}>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <button onClick={join} disabled={busy || pickup === dropoff}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl">
            {busy ? 'Sending…' : 'Send join request'}
          </button>
          {pickup === dropoff && <p className="text-xs text-red-600">Pickup and drop-off must be different.</p>}
          <p className="text-xs text-slate-400">The driver reviews your stops and decides whether to accept.</p>
        </div>
      )}

      {!ride.is_mine && !canJoin && !mine && (
        <p className="text-center text-sm text-slate-500">This ride is no longer accepting requests.</p>
      )}
    </div>
  )
}