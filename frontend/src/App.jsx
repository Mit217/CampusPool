import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { getToken } from './api'
import Auth from './pages/Auth'
import Search from './pages/Search'
import RideDetail from './pages/RideDetail'
import CreateRide from './pages/CreateRide'
import MyRides from './pages/MyRides'
import Layout from './components/Layout'
import { ToastProvider } from './components/Toast'

function Protected({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route element={<Protected><Layout /></Protected>}>
            <Route path="/" element={<Search />} />
            <Route path="/rides/:id" element={<RideDetail />} />
            <Route path="/create" element={<CreateRide />} />
            <Route path="/my" element={<MyRides />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}