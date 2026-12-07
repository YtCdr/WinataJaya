import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Container, Spinner } from 'react-bootstrap'
import { supabase } from './supabaseClient'
import Login from './pages/Login'
import NavbarApp from './components/NavbarApp'

// Halaman sementara sebelum fitur lengkap dibuat
const PlaceholderPage = ({ title }) => (
  <Container>
    <div className="bg-white p-4 rounded-3 shadow-sm">
      <h4 className="fw-bold">{title}</h4>
      <p className="text-muted mb-0">Halaman ini siap diisi komponen pada tahap berikutnya.</p>
    </div>
  </Container>
)

export default function App() {
  const [session, setSession] = useState(null)
  const [loadingSession, setLoadingSession] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoadingSession(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loadingSession) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <Spinner animation="border" variant="success" />
      </div>
    )
  }

  return (
    <BrowserRouter>
      {session && <NavbarApp />}
      <Routes>
        <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
        <Route path="/" element={session ? <PlaceholderPage title="Dasbor Toko Pakan" /> : <Navigate to="/login" />} />
        <Route path="/pakan" element={session ? <PlaceholderPage title="Kelola Stok Pakan" /> : <Navigate to="/login" />} />
        <Route path="/kategori" element={session ? <PlaceholderPage title="Kelola Kategori" /> : <Navigate to="/login" />} />
        <Route path="/transaksi" element={session ? <PlaceholderPage title="Kelola Transaksi" /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to={session ? '/' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  )
}