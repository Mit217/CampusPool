import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { getToken } from './api'
import Auth from './pages/Auth'

function Protected({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />
}

function Home() {
  return <div className="p-6 text-xl">Logged in! Search page comes next.</div>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/" element={<Protected><Home /></Protected>} />
      </Routes>
    </BrowserRouter>
  )
}