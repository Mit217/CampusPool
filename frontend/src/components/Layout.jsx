import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, getUser } from '../api'
import Bell from './Bell'

const TABS = [
  { to: '/', label: 'Find', icon: '🔍', end: true },
  { to: '/create', label: 'Create', icon: '➕' },
  { to: '/my', label: 'My rides', icon: '🧾' },
]

export default function Layout() {
  const navigate = useNavigate()
  const user = getUser()

  function logout() {
    clearSession()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-lg mx-auto pb-20">
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-100 px-4 py-3 flex items-center justify-between">
          <span className="font-bold text-lg text-slate-900">🚗 CampusPool</span>
          <div className="flex items-center gap-3 text-sm">
            <Bell />
            <span className="text-slate-500">{user?.name}</span>
            <button onClick={logout} className="text-slate-400 hover:text-red-600">Log out</button>
        </div>
        </header>
        <main className="p-4"><Outlet /></main>
      </div>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200">
        <div className="max-w-lg mx-auto grid grid-cols-3">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end}
              className={({ isActive }) =>
                `flex flex-col items-center py-2 text-xs ${isActive ? 'text-emerald-700 font-semibold' : 'text-slate-500'}`}>
              <span className="text-lg">{t.icon}</span>{t.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}