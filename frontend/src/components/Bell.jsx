import { useEffect, useState } from 'react'
import { api } from '../api'
import { formatTime } from '../helpers'

export default function Bell() {
  const [data, setData] = useState({ unread: 0, items: [] })
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => api.notifications().then((d) => { if (alive) setData(d) }).catch(() => {})
    load()
    const t = setInterval(load, 10000)
    return () => { alive = false; clearInterval(t) }
  }, [])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && data.unread > 0) {
      await api.markRead().catch(() => {})
      setData((d) => ({ ...d, unread: 0 }))   // items keep their old is_read flag so new ones stay highlighted
    }
  }

  return (
    <div className="relative">
      <button onClick={toggle} className="relative text-xl" aria-label="Notifications">
        🔔
        {data.unread > 0 && (
          <span className="absolute -top-1 -right-2 bg-red-600 text-white text-[10px] font-bold rounded-full min-w-4 h-4 px-1 flex items-center justify-center">
            {data.unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 max-h-96 overflow-y-auto bg-white rounded-2xl shadow-xl border border-slate-100 z-20">
          {data.items.length === 0
            ? <p className="p-4 text-sm text-slate-500 text-center">No notifications yet</p>
            : data.items.map((n) => (
                <div key={n.id} className={`px-4 py-3 border-b border-slate-50 last:border-0 ${n.is_read ? '' : 'bg-emerald-50'}`}>
                  <p className="text-sm text-slate-800">{n.message}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{formatTime(n.created_at)}</p>
                </div>
              ))}
        </div>
      )}
    </div>
  )
}