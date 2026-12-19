const STYLES = {
  open: 'bg-emerald-100 text-emerald-800',
  accepted: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  full: 'bg-slate-200 text-slate-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-red-100 text-red-700',
}
const LABELS = { open: 'Open', accepted: 'Accepted', pending: 'Pending', full: 'Full',
                 rejected: 'Declined', cancelled: 'Cancelled' }

export default function StatusBadge({ status }) {
  return (
    <span className={`text-xs font-medium px-2 py-1 rounded-full ${STYLES[status] || STYLES.full}`}>
      {LABELS[status] || status}
    </span>
  )
}