import { useState, useEffect } from 'react'
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  Form,
  InputGroup,
  Spinner,
  Offcanvas,
  ListGroup,
  Navbar,
} from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

// GANTI DENGAN NOMOR WHATSAPP TUJUAN (Format: 628xxxxxxxxxx)
const NOMOR_WA_TOKO = '6285138759856'

export default function Katalog() {
  const navigate = useNavigate()
  const [produkList, setProdukList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterHewan, setFilterHewan] = useState('Semua')

  // State Data Pembeli yang Login
  const [pembeliAktif, setPembeliAktif] = useState(null)

  // State Keranjang & Form Pemesan
  const [keranjang, setKeranjang] = useState([])
  const [showCart, setShowCart] = useState(false)
  const [namaPemesan, setNamaPemesan] = useState('')
  const [metodeAmbil, setMetodeAmbil] = useState('Ambil di Toko')
  const [alamatCatatan, setAlamatCatatan] = useState('')

  useEffect(() => {
    // Cek apakah pembeli sudah masuk lewat halaman Login Pembeli
    const savedPembeli = localStorage.getItem('winata_pembeli')
    if (savedPembeli) {
      try {
        const parsed = JSON.parse(savedPembeli)
        setPembeliAktif(parsed)
        if (parsed.nama) setNamaPemesan(parsed.nama)
        if (parsed.alamat) setAlamatCatatan(parsed.alamat)
      } catch {
        localStorage.removeItem('winata_pembeli')
      }
    }

    const fetchProduk = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('produk_pakan')
        .select('*')
        .order('nama_pakan', { ascending: true })

      if (!error && data) {
        setProdukList(data)
      }
      setLoading(false)
    }

    fetchProduk()
  }, [])

  const handleLogoutPembeli = () => {
    localStorage.removeItem('winata_pembeli')
    setPembeliAktif(null)
    setNamaPemesan('')
    setAlamatCatatan('')
    navigate('/login')
  }

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka)
  }

  // Tambah produk ke keranjang
  const tambahKeKeranjang = (produk) => {
    setKeranjang((prev) => {
      const existing = prev.find((item) => item.id === produk.id)
      if (existing) {
        if (existing.qty >= produk.stok) return prev
        return prev.map((item) =>
          item.id === produk.id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      return [...prev, { ...produk, qty: 1 }]
    })
  }

  // Ubah jumlah item di keranjang
  const ubahQty = (id, delta) => {
    setKeranjang((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item
          const nextQty = item.qty + delta
          if (nextQty > item.stok) return item
          return { ...item, qty: nextQty }
        })
        .filter((item) => item.qty > 0)
    )
  }

  const totalItem = keranjang.reduce((acc, item) => acc + item.qty, 0)
  const totalHarga = keranjang.reduce((acc, item) => acc + item.harga_jual * item.qty, 0)

  // Kirim pesanan ke WhatsApp
  const handlePesanWhatsApp = (e) => {
    e.preventDefault()
    if (keranjang.length === 0) return

    if (!namaPemesan.trim()) {
      alert('Silakan isi nama pemesan terlebih dahulu.')
      return
    }

    if (metodeAmbil === 'Antar ke Alamat' && !alamatCatatan.trim()) {
      alert(
        'Mohon isi alamat lengkap pengiriman terlebih dahulu karena Anda memilih Antar ke Alamat (Delivery).'
      )
      return
    }

    const daftarItemTeks = keranjang
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.nama_pakan} (${item.qty} ${item.satuan}) - ${formatRupiah(
            item.harga_jual * item.qty
          )}`
      )
      .join('\n')

    const infoWaPembeli = pembeliAktif?.noWa ? `\n- No. WA Pembeli: ${pembeliAktif.noWa}` : ''

    const pesan =
      `Halo *Toko Pakan Winata Jaya*, saya ingin memesan pakan:\n\n` +
      `*Daftar Pesanan:*\n${daftarItemTeks}\n\n` +
      `*Estimasi Total:* ${formatRupiah(totalHarga)}\n\n` +
      `*Data Pemesan:*\n` +
      `- Nama: ${namaPemesan.trim()}${infoWaPembeli}\n` +
      `- Pengambilan: ${metodeAmbil}\n` +
      `- Alamat / Catatan: ${alamatCatatan.trim() || '-'}`

    const waUrl = `https://wa.me/${NOMOR_WA_TOKO}?text=${encodeURIComponent(pesan)}`
    window.open(waUrl, '_blank')
  }

  const filteredProduk = produkList.filter((item) => {
    const matchSearch = item.nama_pakan.toLowerCase().includes(search.toLowerCase())
    const matchHewan = filterHewan === 'Semua' || item.jenis_hewan === filterHewan
    return matchSearch && matchHewan
  })

  const getBadgeHewan = (hewan) => {
    if (hewan === 'Ayam') return 'warning'
    if (hewan === 'Burung') return 'info'
    if (hewan === 'Kucing') return 'primary'
    return 'secondary'
  }

  return (
    <div className="min-vh-100 bg-light pb-5 overflow-x-clip">
      {/* Header Navigasi Atas */}
      <Navbar bg="success" variant="dark" className="shadow-sm sticky-top py-2">
        <Container className="d-flex align-items-center justify-content-between gap-2 flex-nowrap">
          <Navbar.Brand
            className="fw-bold d-flex align-items-center gap-2 me-0 text-truncate"
            style={{ minWidth: 0, fontSize: '1rem' }}
          >
            <i className="bi bi-shop fs-5 flex-shrink-0"></i>
            <span className="d-none d-sm-inline">Toko Pakan Winata Jaya</span>
            <span className="d-inline d-sm-none text-truncate">Winata Jaya</span>
          </Navbar.Brand>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Button
              variant="warning"
              size="sm"
              className="fw-semibold d-inline-flex align-items-center text-nowrap"
              onClick={() => setShowCart(true)}
            >
              <i className="bi bi-cart3 me-1"></i>
              <span>Keranjang</span>
              {totalItem > 0 && (
                <Badge bg="danger" pill className="ms-1">
                  {totalItem}
                </Badge>
              )}
            </Button>

            {pembeliAktif ? (
              <Button
                variant="outline-light"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap"
                onClick={handleLogoutPembeli}
                title="Keluar Akun Pembeli"
              >
                <i className="bi bi-box-arrow-right me-sm-1"></i>
                <span className="d-none d-sm-inline">Keluar</span>
              </Button>
            ) : (
              <Button
                as={Link}
                to="/login"
                variant="outline-light"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap"
                title="Login Pembeli / Admin"
              >
                <i className="bi bi-person-circle me-sm-1"></i>
                <span className="d-none d-sm-inline">Login</span>
              </Button>
            )}
          </div>
        </Container>
      </Navbar>

      <Container className="mt-3">
        {/* Background Title Toko Pakan Winata Jaya */}
        <div
          className="rounded-4 shadow-sm overflow-hidden mb-3 text-white position-relative"
          style={{
            background: 'linear-gradient(135deg, #0b3d24 0%, #198754 55%, #2e7d32 100%)',
            borderBottom: '4px solid #ffc107',
          }}
        >
          {/* Aksen Lingkaran Latar */}
          <div
            style={{
              position: 'absolute',
              top: '-45px',
              right: '-35px',
              width: '180px',
              height: '180px',
              borderRadius: '50%',
              background: 'rgba(255, 193, 7, 0.16)',
            }}
          />

          <div className="p-3 p-md-4 position-relative">
            <Row className="align-items-center g-3">
              <Col md={8}>
                <div className="d-flex align-items-center gap-3">
                  <img
                    src="/WinataJaya.png"
                    alt="Logo Toko Pakan Winata Jaya"
                    className="rounded-3 bg-white p-1 shadow-sm flex-shrink-0"
                    style={{ width: '68px', height: '68px', objectFit: 'contain' }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <Badge bg="warning" text="dark" className="fw-semibold">
                        <i className="bi bi-patch-check-fill me-1"></i>Katalog Resmi
                      </Badge>
                      {pembeliAktif && (
                        <Badge bg="light" text="dark" className="fw-semibold">
                          <i className="bi bi-person-check-fill text-success me-1"></i>
                          Halo, {pembeliAktif.nama}
                        </Badge>
                      )}
                    </div>
                    <h3 className="fw-bold mb-1" style={{ letterSpacing: '0.4px' }}>
                      TOKO PAKAN &ldquo;WINATA JAYA&rdquo;
                    </h3>
                    <p className="small mb-0 opacity-90">
                      <i className="bi bi-geo-alt-fill text-warning me-1"></i>
                      Jl. Cijantra, Gunung Batu &nbsp;|&nbsp;
                      <i className="bi bi-whatsapp text-warning me-1"></i>
                      0822 9981 7904
                    </p>
                  </div>
                </div>
              </Col>
              <Col md={4} className="text-md-end">
                <div className="d-inline-block bg-white bg-opacity-10 rounded-3 px-3 py-2 border border-light border-opacity-25">
                  <div className="small opacity-75">Total Produk Tersedia</div>
                  <div className="fw-bold fs-5 text-warning">
                    {produkList.length} Jenis Pakan
                  </div>
                </div>
              </Col>
            </Row>
          </div>

          {/* Banner Gambar Toko */}
          <div className="bg-white">
            <img
              src="/banner-toko.jpg"
              alt="Banner Toko Pakan Winata Jaya"
              className="img-fluid w-100 d-block"
            />
          </div>
        </div>

        {/* Pencarian & Filter */}
        <Card className="border-0 shadow-sm p-3 p-md-4 mb-4 rounded-4">
          <Row className="align-items-center g-3">
            <Col lg={5}>
              <h5 className="fw-bold mb-1">Katalog Produk Pakan Hewan</h5>
              <p className="text-muted small mb-0">
                Pilih pakan ayam, burung, kucing, dan lainnya lalu kirim pesanan langsung via WhatsApp.
              </p>
            </Col>
            <Col md={6} lg={4}>
              <InputGroup>
                <InputGroup.Text className="bg-white">
                  <i className="bi bi-search text-muted"></i>
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Cari nama pakan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={6} lg={3}>
              <Form.Select value={filterHewan} onChange={(e) => setFilterHewan(e.target.value)}>
                <option value="Semua">Semua Jenis Hewan</option>
                <option value="Ayam">Pakan Ayam</option>
                <option value="Burung">Pakan Burung</option>
                <option value="Kucing">Pakan Kucing</option>
                <option value="Lainnya">Lainnya</option>
              </Form.Select>
            </Col>
          </Row>
        </Card>

        {/* Grid Semua Produk */}
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="success" />
            <p className="text-muted small mt-2">Memuat katalog pakan...</p>
          </div>
        ) : filteredProduk.length === 0 ? (
          <Card className="border-0 shadow-sm p-5 text-center text-muted rounded-4">
            Produk pakan tidak ditemukan.
          </Card>
        ) : (
          <Row className="g-3">
            {filteredProduk.map((item) => {
              const habis = item.stok <= 0
              const itemDiKeranjang = keranjang.find((k) => k.id === item.id)

              return (
                <Col key={item.id} sm={6} md={4} lg={3}>
                  <Card className="h-100 border-0 shadow-sm overflow-hidden rounded-4">
                    {/* Foto Produk */}
                    {item.foto_url ? (
                      <Card.Img
                        variant="top"
                        src={item.foto_url}
                        alt={item.nama_pakan}
                        style={{ height: '185px', objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        className="bg-light d-flex flex-column align-items-center justify-content-center text-muted border-bottom"
                        style={{ height: '165px' }}
                      >
                        <i className="bi bi-image fs-1 opacity-50"></i>
                        <small className="opacity-75">Belum ada foto</small>
                      </div>
                    )}

                    <Card.Body className="d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <Badge
                          bg={getBadgeHewan(item.jenis_hewan)}
                          text={
                            item.jenis_hewan === 'Ayam' || item.jenis_hewan === 'Burung'
                              ? 'dark'
                              : 'white'
                          }
                        >
                          {item.jenis_hewan}
                        </Badge>
                        {habis ? (
                          <Badge bg="danger">Stok Habis</Badge>
                        ) : (
                          <Badge bg="success">
                            Stok: {item.stok} {item.satuan}
                          </Badge>
                        )}
                      </div>

                      <h6 className="fw-bold mb-1">{item.nama_pakan}</h6>

                      {/* Deskripsi Produk */}
                      {item.deskripsi && (
                        <p
                          className="text-muted small mb-2"
                          style={{ fontSize: '0.82rem', lineHeight: '1.4' }}
                        >
                          {item.deskripsi}
                        </p>
                      )}

                      <div className="text-success fw-bold fs-5 mb-3 mt-auto pt-1">
                        {formatRupiah(item.harga_jual)}{' '}
                        <span className="text-muted fw-normal fs-6">/ {item.satuan}</span>
                      </div>

                      <div>
                        {habis ? (
                          <Button variant="secondary" size="sm" className="w-100" disabled>
                            Stok Kosong
                          </Button>
                        ) : itemDiKeranjang ? (
                          <div className="d-flex align-items-center justify-content-between bg-light rounded p-1 border">
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => ubahQty(item.id, -1)}
                            >
                              <i className="bi bi-dash"></i>
                            </Button>
                            <span className="fw-bold small">
                              {itemDiKeranjang.qty} {item.satuan}
                            </span>
                            <Button
                              variant="outline-success"
                              size="sm"
                              disabled={itemDiKeranjang.qty >= item.stok}
                              onClick={() => ubahQty(item.id, 1)}
                            >
                              <i className="bi bi-plus"></i>
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="success"
                            size="sm"
                            className="w-100"
                            onClick={() => tambahKeKeranjang(item)}
                          >
                            <i className="bi bi-cart-plus me-1"></i> Tambah Pesanan
                          </Button>
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              )
            })}
          </Row>
        )}
      </Container>

      {/* Panel Keranjang & Checkout WhatsApp */}
      <Offcanvas show={showCart} onHide={() => setShowCart(false)} placement="end">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title className="fw-bold">
            <i className="bi bi-cart3 me-2 text-success"></i>Keranjang Pesanan
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column">
          {keranjang.length === 0 ? (
            <div className="text-center text-muted my-auto">
              <i className="bi bi-bag-x fs-1 d-block mb-2"></i>
              Belum ada pakan yang dipilih.
            </div>
          ) : (
            <>
              <ListGroup variant="flush" className="mb-3">
                {keranjang.map((item) => (
                  <ListGroup.Item
                    key={item.id}
                    className="d-flex justify-content-between align-items-center px-0"
                  >
                    <div>
                      <div className="fw-semibold small">{item.nama_pakan}</div>
                      <small className="text-muted">
                        {item.qty} {item.satuan} x {formatRupiah(item.harga_jual)}
                      </small>
                    </div>
                    <div className="d-flex align-items-center gap-1">
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => ubahQty(item.id, -1)}
                      >
                        -
                      </Button>
                      <span className="px-1 fw-bold small">{item.qty}</span>
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        disabled={item.qty >= item.stok}
                        onClick={() => ubahQty(item.id, 1)}
                      >
                        +
                      </Button>
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>

              <div className="d-flex justify-content-between fw-bold fs-6 border-top border-bottom py-2 mb-3">
                <span>Estimasi Total</span>
                <span className="text-success">{formatRupiah(totalHarga)}</span>
              </div>

              <Form onSubmit={handlePesanWhatsApp} className="mt-auto">
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">
                    Nama Pemesan <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    size="sm"
                    placeholder="Masukkan nama Anda"
                    value={namaPemesan}
                    onChange={(e) => setNamaPemesan(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Metode Pengambilan</Form.Label>
                  <Form.Select
                    size="sm"
                    value={metodeAmbil}
                    onChange={(e) => setMetodeAmbil(e.target.value)}
                  >
                    <option value="Ambil di Toko">Ambil Sendiri di Toko</option>
                    <option value="Antar ke Alamat">Antar ke Alamat (Delivery)</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">
                    {metodeAmbil === 'Antar ke Alamat' ? (
                      <>
                        Alamat Lengkap Pengiriman <span className="text-danger">*</span>
                      </>
                    ) : (
                      'Catatan Tambahan (Opsional)'
                    )}
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    size="sm"
                    placeholder={
                      metodeAmbil === 'Antar ke Alamat'
                        ? 'Wajib isi alamat lengkap pengiriman...'
                        : 'Catatan tambahan jika ada (opsional)...'
                    }
                    value={alamatCatatan}
                    onChange={(e) => setAlamatCatatan(e.target.value)}
                    required={metodeAmbil === 'Antar ke Alamat'}
                  />
                </Form.Group>

                <Button variant="success" type="submit" className="w-100 fw-semibold">
                  <i className="bi bi-whatsapp me-2"></i>Kirim Pesanan via WhatsApp
                </Button>
              </Form>
            </>
          )}
        </Offcanvas.Body>
      </Offcanvas>
    </div>
  )
}