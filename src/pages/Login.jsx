import { useState } from 'react'
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
  Spinner,
  Badge,
  Nav,
  InputGroup,
} from 'react-bootstrap'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Login() {
  const navigate = useNavigate()

  // Pilihan peran login: 'pembeli' atau 'admin'
  const [role, setRole] = useState('pembeli')

  // State Form Login Pembeli
  const [namaPembeli, setNamaPembeli] = useState('')
  const [noWaPembeli, setNoWaPembeli] = useState('')
  const [alamatPembeli, setAlamatPembeli] = useState('')

  // State Form Login Admin
  const [emailAdmin, setEmailAdmin] = useState('')
  const [passwordAdmin, setPasswordAdmin] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // Proses Masuk sebagai Pembeli -> langsung ke Katalog
  const handleLoginPembeli = (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!namaPembeli.trim()) {
      setErrorMsg('Silakan masukkan nama lengkap Anda.')
      return
    }
    if (!noWaPembeli.trim()) {
      setErrorMsg('Silakan masukkan nomor WhatsApp aktif Anda.')
      return
    }

    const dataPembeli = {
      role: 'pembeli',
      nama: namaPembeli.trim(),
      noWa: noWaPembeli.trim(),
      alamat: alamatPembeli.trim(),
    }

    localStorage.setItem('winata_pembeli', JSON.stringify(dataPembeli))
    navigate('/katalog')
  }

  // Proses Masuk sebagai Admin -> ke Halaman Kelola Toko
  const handleLoginAdmin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    const { error } = await supabase.auth.signInWithPassword({
      email: emailAdmin.trim(),
      password: passwordAdmin,
    })

    if (error) {
      setErrorMsg('Login Admin gagal: Email atau password tidak sesuai.')
      setLoading(false)
      return
    }

    localStorage.removeItem('winata_pembeli')
    setLoading(false)
    navigate('/')
  }

  return (
    <div
      className="min-vh-100 d-flex flex-column justify-content-center py-4"
      style={{
        background: 'linear-gradient(160deg, #e8f5e9 0%, #f8f9fa 55%, #fff8e1 100%)',
      }}
    >
      <Container>
        <Row className="justify-content-center">
          <Col md={8} lg={6} xl={5}>
            {/* Background Title Toko Pakan Winata Jaya */}
            <div
              className="rounded-4 p-4 mb-3 text-white shadow position-relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #0f5132 0%, #198754 60%, #2e7d32 100%)',
                borderBottom: '4px solid #ffc107',
              }}
            >
              {/* Dekorasi Cahaya Latar */}
              <div
                style={{
                  position: 'absolute',
                  top: '-30px',
                  right: '-30px',
                  width: '130px',
                  height: '130px',
                  borderRadius: '50%',
                  background: 'rgba(255, 193, 7, 0.18)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: '-40px',
                  left: '-20px',
                  width: '110px',
                  height: '110px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.08)',
                }}
              />

              <div className="d-flex align-items-center gap-3 position-relative">
                <img
                  src="/WinataJaya.png"
                  alt="Logo Winata Jaya"
                  className="rounded-3 bg-white p-1 shadow-sm flex-shrink-0"
                  style={{ width: '62px', height: '62px', objectFit: 'contain' }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
                <div>
                  <Badge bg="warning" text="dark" className="mb-1 fw-semibold">
                    <i className="bi bi-shop me-1"></i>Portal Resmi Toko
                  </Badge>
                  <h4 className="fw-bold mb-1" style={{ letterSpacing: '0.3px' }}>
                    TOKO PAKAN WINATA JAYA
                  </h4>
                  <p className="small mb-0 opacity-90">
                    Sedia Pakan Ayam, Burung, Kucing, Ikan & Aksesoris
                  </p>
                </div>
              </div>
            </div>

            {/* Kartu Dual Login */}
            <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
              <Card.Header className="bg-white border-bottom pt-3 px-3 pb-0">
                <Nav variant="pills" className="nav-justified gap-2 pb-3">
                  <Nav.Item>
                    <Nav.Link
                      active={role === 'pembeli'}
                      onClick={() => {
                        setRole('pembeli')
                        setErrorMsg('')
                      }}
                      className={`fw-semibold rounded-3 py-2 ${
                        role === 'pembeli' ? 'bg-success text-white shadow-sm' : 'bg-light text-dark'
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <i className="bi bi-bag-heart-fill me-2"></i>Login Pembeli
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link
                      active={role === 'admin'}
                      onClick={() => {
                        setRole('admin')
                        setErrorMsg('')
                      }}
                      className={`fw-semibold rounded-3 py-2 ${
                        role === 'admin' ? 'bg-dark text-white shadow-sm' : 'bg-light text-dark'
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <i className="bi bi-shield-lock-fill me-2"></i>Login Admin
                    </Nav.Link>
                  </Nav.Item>
                </Nav>
              </Card.Header>

              <Card.Body className="p-4">
                {errorMsg && (
                  <Alert variant="danger" className="py-2 small">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    {errorMsg}
                  </Alert>
                )}

                {role === 'pembeli' ? (
                  /* FORM LOGIN PEMBELI */
                  <Form onSubmit={handleLoginPembeli}>
                    <div className="mb-3">
                      <h5 className="fw-bold mb-1">Masuk Sebagai Pembeli</h5>
                      <p className="text-muted small mb-0">
                        Isi data singkat untuk melihat seluruh katalog produk & memesan langsung via WhatsApp.
                      </p>
                    </div>

                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold">
                        Nama Lengkap <span className="text-danger">*</span>
                      </Form.Label>
                      <InputGroup>
                        <InputGroup.Text className="bg-light">
                          <i className="bi bi-person text-success"></i>
                        </InputGroup.Text>
                        <Form.Control
                          type="text"
                          placeholder="Contoh: Budi Santoso"
                          value={namaPembeli}
                          onChange={(e) => setNamaPembeli(e.target.value)}
                          required
                        />
                      </InputGroup>
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold">
                        Nomor WhatsApp <span className="text-danger">*</span>
                      </Form.Label>
                      <InputGroup>
                        <InputGroup.Text className="bg-light">
                          <i className="bi bi-whatsapp text-success"></i>
                        </InputGroup.Text>
                        <Form.Control
                          type="tel"
                          placeholder="Contoh: 081234567890"
                          value={noWaPembeli}
                          onChange={(e) => setNoWaPembeli(e.target.value)}
                          required
                        />
                      </InputGroup>
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label className="small fw-semibold">
                        Alamat Pengiriman <span className="text-muted fw-normal">(Opsional)</span>
                      </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={2}
                        placeholder="Isi alamat lengkap jika ingin pesanan diantar (delivery)..."
                        value={alamatPembeli}
                        onChange={(e) => setAlamatPembeli(e.target.value)}
                      />
                    </Form.Group>

                    <Button
                      variant="success"
                      type="submit"
                      className="w-100 fw-semibold py-2 rounded-3 mb-2"
                    >
                      <i className="bi bi-grid-fill me-2"></i>Masuk & Lihat Katalog Produk
                    </Button>

                    <div className="text-center mt-2">
                      <Link to="/katalog" className="text-decoration-none small text-success fw-semibold">
                        Lewati & langsung lihat katalog tanpa isi data →
                      </Link>
                    </div>
                  </Form>
                ) : (
                  /* FORM LOGIN ADMIN */
                  <Form onSubmit={handleLoginAdmin}>
                    <div className="mb-3">
                      <h5 className="fw-bold mb-1">Masuk Sebagai Admin Toko</h5>
                      <p className="text-muted small mb-0">
                        Khusus pemilik/pengelola untuk menambah stok pakan, foto produk, dan mencatat transaksi.
                      </p>
                    </div>

                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold">Email Admin</Form.Label>
                      <InputGroup>
                        <InputGroup.Text className="bg-light">
                          <i className="bi bi-envelope text-dark"></i>
                        </InputGroup.Text>
                        <Form.Control
                          type="email"
                          placeholder="admin@winatajaya.com"
                          value={emailAdmin}
                          onChange={(e) => setEmailAdmin(e.target.value)}
                          required
                        />
                      </InputGroup>
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label className="small fw-semibold">Password</Form.Label>
                      <InputGroup>
                        <InputGroup.Text className="bg-light">
                          <i className="bi bi-key text-dark"></i>
                        </InputGroup.Text>
                        <Form.Control
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Masukkan password admin"
                          value={passwordAdmin}
                          onChange={(e) => setPasswordAdmin(e.target.value)}
                          required
                        />
                        <Button
                          variant="outline-secondary"
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </Button>
                      </InputGroup>
                    </Form.Group>

                    <Button
                      variant="dark"
                      type="submit"
                      className="w-100 fw-semibold py-2 rounded-3"
                      disabled={loading}
                    >
                      {loading ? (
                        <Spinner animation="border" size="sm" />
                      ) : (
                        <>
                          <i className="bi bi-box-arrow-in-right me-2"></i>Masuk ke Dasbor Admin
                        </>
                      )}
                    </Button>
                  </Form>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  )
}