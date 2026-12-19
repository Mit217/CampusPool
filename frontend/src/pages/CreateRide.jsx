import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useToast } from '../components/Toast'

const field = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

function nowLocal() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function CreateRide() {
  const navigate = useNavigate()
  const toast = useToast()
  const [type, setType] = useState('own_vehicle')
  const [locations, setLocations] = useState([])
  const [f, setF] = useState({ origin_id: '', destination_id: '', time: '', seats: '3', cost: '', notes: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { api.locations().then(setLocations).catch((e) => setError(e.message)) }, [])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const isCab = type === 'shared_cab'

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (f.origin_id === f.destination_id) return setError('Origin and destination must be different')
    if (new Date(f.time) <= new Date()) return setError('Departure time must be in the future')

    setBusy(true)
    try {
      const ride = await api.createRide({
        ride_type: type,
        origin_id: Number(f.origin_id),
        destination_id: Number(f.destination_id),
        depart_at: new Date(f.time).toISOString(),
        total_seats: Number(f.seats),
        total_cost: f.cost === '' ? null : Number(f.cost),
        notes: f.notes,
      })
      toast('Ride created!')
      navigate(`/rides/${ride.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Create a ride</h1>

      <div className="grid grid-cols-2 gap-2">
        {[['own_vehicle', '🚗 Own vehicle', "I'm driving"], ['shared_cab', '🚕 Shared cab', "I'll book a cab"]].map(([v, label, sub]) => (
          <button key={v} type="button" onClick={() => setType(v)}
            className={`rounded-2xl border-2 p-3 text-left transition ${
              type === v ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
            <div className="font-semibold text-slate-900">{label}</div>
            <div className="text-xs text-slate-500">{sub}</div>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <label className="block text-sm text-slate-600">From
          <select className={`${field} mt-1`} value={f.origin_id} onChange={set('origin_id')} required>
            <option value="" disabled>Choose a pickup point</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <label className="block text-sm text-slate-600">To
          <select className={`${field} mt-1`} value={f.destination_id} onChange={set('destination_id')} required>
            <option value="" disabled>Choose a destination</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <label className="block text-sm text-slate-600">Departure time
          <input type="datetime-local" className={`${field} mt-1`} min={nowLocal()}
            value={f.time} onChange={set('time')} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-slate-600">Seats for others
            <input type="number" min="1" max="6" className={`${field} mt-1`}
              value={f.seats} onChange={set('seats')} required />
          </label>
          <label className="block text-sm text-slate-600">
            {isCab ? 'Cab fare (₹)' : 'Fuel cost (₹)'}
            <input type="number" min="0" step="1" className={`${field} mt-1`}
              placeholder={isCab ? 'After booking' : 'Estimate'} value={f.cost} onChange={set('cost')} />
          </label>
        </div>
        <p className="text-xs text-slate-400">
          {isCab
            ? 'Book the cab yourself in Uber/Rapido/etc. CampusPool only coordinates. Add the real fare once you know it.'
            : 'Cost is split equally between you and the accepted passengers.'}
        </p>
        <label className="block text-sm text-slate-600">Notes (optional)
          <input className={`${field} mt-1`} maxLength={300} placeholder="e.g. Swift, leaving from main gate"
            value={f.notes} onChange={set('notes')} />
        </label>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      <button disabled={busy}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl">
        {busy ? 'Creating…' : 'Create ride'}
      </button>
    </form>
  )
}