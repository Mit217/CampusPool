const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export function getToken() { return localStorage.getItem('token') }
export function setSession(token, user) {
  localStorage.setItem('token', token)
  localStorage.setItem('user', JSON.stringify(user))
}
export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}
export function getUser() {
  try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(BASE + path, {
      method, headers, body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error("Can't reach the server. Check your connection.")
  }

  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && token) {          // expired or invalid token
    clearSession()
    window.location.href = '/login'
  }
  if (!res.ok) throw new Error(data.error || data.msg || 'Something went wrong')
  return data
}

export const api = {
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  locations: () => request('/locations'),
  searchRides: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v != null)
    ).toString()
    return request('/rides' + (qs ? `?${qs}` : ''))
  },
  getRide: (id) => request(`/rides/${id}`),
  createRide: (b) => request('/rides', { method: 'POST', body: b }),
  setCost: (id, total_cost) => request(`/rides/${id}/cost`, { method: 'PATCH', body: { total_cost } }),
  cancelRide: (id) => request(`/rides/${id}/cancel`, { method: 'POST' }),
  joinRide: (id, b) => request(`/rides/${id}/join`, { method: 'POST', body: b }),
  rideRequests: (id) => request(`/rides/${id}/requests`),
  acceptRequest: (id) => request(`/requests/${id}/accept`, { method: 'POST' }),
  rejectRequest: (id) => request(`/requests/${id}/reject`, { method: 'POST' }),
  cancelRequest: (id) => request(`/requests/${id}/cancel`, { method: 'POST' }),
  myRides: () => request('/my/rides'),
  notifications: () => request('/notifications'),
  markRead: () => request('/notifications/read', { method: 'POST' }),
}