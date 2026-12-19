import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, setSession } from '../api'

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = mode === 'login'
        ? await api.login({ email: form.email, password: form.password })
        : await api.register(form)
      setSession(data.token, data.user)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const input = 'w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500'

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">🚗</div>
          <h1 className="text-3xl font-bold text-slate-900">CampusPool</h1>
          <p className="text-slate-500 mt-1">Same route. Shared ride. Smarter commute.</p>
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
          <div className="flex bg-slate-100 rounded-xl p-1 mb-2">
            {['login', 'register'].map((m) => (
              <button key={m} type="button" onClick={() => { setMode(m); setError('') }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  mode === m ? 'bg-white shadow text-slate-900' : 'text-slate-500'}`}>
                {m === 'login' ? 'Log in' : 'Sign up'}
              </button>
            ))}
          </div>

          {mode === 'register' && (
            <>
              <input className={input} placeholder="Full name" value={form.name} onChange={set('name')} required />
              <input className={input} placeholder="Phone (shared only after acceptance)" value={form.phone} onChange={set('phone')} />
            </>
          )}
          <input className={input} type="email" placeholder="College email (@rset.edu.in)"
            value={form.email} onChange={set('email')} required />
          <input className={input} type="password" placeholder="Password (min 6 characters)"
            value={form.password} onChange={set('password')} required />

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <button disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition">
            {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-4">Demo: anjali@rset.edu.in / demo123</p>
      </div>
    </div>
  )
}