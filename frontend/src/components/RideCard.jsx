import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import { formatTime } from '../helpers'

export default function RideCard({ ride }) {
  const isCab = ride.ride_type === 'shared_cab'
  const badge = ride.my_request ? ride.my_request.status : ride.status
  const accepted = ride.my_request?.status === 'accepted'
  const showJoinPrice = !ride.is_mine && !accepted && ride.per_head_if_join != null
  const price = showJoinPrice ? ride.per_head_if_join : ride.per_head
  return (
    <Link to={`/rides/${ride.id}`}
      className="block bg-white rounded-2xl border border-slate-100 shadow-sm p-4 active:scale-[0.99] transition">
      <div className="flex items-center justify-between mb-3">
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
          isCab ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'}`}>
          {isCab ? '🚕 Shared cab' : '🚗 Own vehicle'}
        </span>
        {ride.is_mine
          ? <span className="text-xs font-medium px-2 py-1 rounded-full bg-violet-100 text-violet-800">Your ride</span>
          : <StatusBadge status={badge} />}
      </div>

      <p className="font-semibold text-slate-900 leading-snug">
        {ride.origin.name} <span className="text-slate-400">→</span> {ride.destination.name}
      </p>
      <p className="text-sm text-slate-500 mt-1">🕔 {formatTime(ride.depart_at)} · by {ride.creator.name}</p>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
        <span className="text-sm text-slate-700">
          💺 <b>{ride.seats_available}/{ride.total_seats}</b> seats left
        </span>
        <span className="text-sm font-semibold text-emerald-700">
          {price != null ? `₹${price} ${showJoinPrice ? 'if you join' : '/ person'}` : 'Fare TBD'}
        </span>
      </div>
    </Link>
  )
}