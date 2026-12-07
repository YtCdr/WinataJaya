import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Spinner } from 'react-bootstrap'
import { supabase } from './supabaseClient'
import Login from './pages/Login'
import NavbarApp from './components/NavbarApp'
import Dasbor from './pages/Dasbor'
import Kategori from './pages/Kategori'
import StokPakan from './pages/StokPakan'
import Transaksi from './pages/Transaksi'
import Katalog from './pages/Katalog'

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
        <Route path="/katalog" element={<Katalog />} />
        <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
        <Route path="/" element={session ? <Dasbor /> : <Navigate to="/login" />} />
        <Route path="/pakan" element={session ? <StokPakan /> : <Navigate to="/login" />} />
        <Route path="/kategori" element={session ? <Kategori /> : <Navigate to="/login" />} />
        <Route path="/transaksi" element={session ? <Transaksi /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to={session ? '/' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  )
}