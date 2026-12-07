import { useState } from 'react'
import { Container, Card, Form, Button, Alert, Spinner } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setErrorMsg('Email atau password salah. Silakan periksa kembali.')
    }
    setLoading(false)
  }

  return (
    <Container className="min-vh-100 d-flex align-items-center justify-content-center py-4">
      <Card className="card-modern border-0 shadow-sm p-3 p-md-4" style={{ maxWidth: '410px', width: '100%' }}>
        <Card.Body>
          <div className="text-center mb-4">
            <div
              className="bg-success text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-2 shadow-sm"
              style={{ width: '56px', height: '56px' }}
            >
              <i className="bi bi-shop fs-3"></i>
            </div>
            <h4 className="fw-bold mb-1">Toko Pakan Winata Jaya</h4>
            <p className="text-muted small mb-0">Sistem Manajemen Stok & Keuangan UMKM</p>
          </div>

          {errorMsg && (
            <Alert variant="danger" className="py-2 small text-center">
              {errorMsg}
            </Alert>
          )}

          <Form onSubmit={handleLogin}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Email Pemilik / Kasir</Form.Label>
              <Form.Control
                type="email"
                placeholder="admin@tokopakan.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold small">Password</Form.Label>
              <Form.Control
                type="password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Form.Group>

            <Button variant="success" type="submit" className="w-100 fw-semibold" disabled={loading}>
              {loading ? (
                <Spinner animation="border" size="sm" />
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2"></i>Masuk ke Sistem
                </>
              )}
            </Button>
          </Form>

          <div className="text-center mt-3 pt-3 border-top">
            <small className="text-muted d-block mb-2">Ingin membeli pakan hewan?</small>
            <Button as={Link} to="/katalog" variant="outline-success" size="sm" className="w-100">
              <i className="bi bi-shop me-1"></i> Lihat Katalog & Pesan Pakan
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  )
}