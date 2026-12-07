import { useState } from 'react'
import { Container, Card, Form, Button, Alert, Spinner } from 'react-bootstrap'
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
    <Container className="d-flex justify-content-center align-items-center min-vh-100">
      <Card className="card-modern p-4" style={{ maxWidth: '420px', width: '100%' }}>
        <Card.Body>
          <div className="text-center mb-4">
            <div
              className="bg-success text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
              style={{ width: '60px', height: '60px' }}
            >
              <i className="bi bi-shop fs-2"></i>
            </div>
            <h4 className="fw-bold text-dark mb-1">Toko Pakan Berkah</h4>
            <p className="text-muted small">Sistem Manajemen Stok & Keuangan UMKM</p>
          </div>

          {errorMsg && <Alert variant="danger" className="py-2 small">{errorMsg}</Alert>}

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

            <Button variant="success" type="submit" className="w-100 fw-semibold py-2" disabled={loading}>
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Memproses...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2"></i>
                  Masuk ke Sistem
                </>
              )}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  )
}