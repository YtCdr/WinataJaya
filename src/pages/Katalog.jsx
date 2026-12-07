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
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

// GANTI KEMBALI DENGAN NOMOR WHATSAPP KAMU (Format: 628xxxxxxxxxx)
const NOMOR_WA_TOKO = '6285138759856'

export default function Katalog() {
  const [produkList, setProdukList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterHewan, setFilterHewan] = useState('Semua')

  // State Keranjang & Form Pemesan
  const [keranjang, setKeranjang] = useState([])
  const [showCart, setShowCart] = useState(false)
  const [namaPemesan, setNamaPemesan] = useState('')
  const [metodeAmbil, setMetodeAmbil] = useState('Ambil di Toko')
  const [alamatCatatan, setAlamatCatatan] = useState('')

  useEffect(() => {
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
      alert('Mohon isi alamat lengkap pengiriman terlebih dahulu karena Anda memilih Antar ke Alamat (Delivery).')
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

    const pesan =
      `Halo *Toko Pakan Winata Jaya*, saya ingin memesan pakan:\n\n` +
      `*Daftar Pesanan:*\n${daftarItemTeks}\n\n` +
      `*Estimasi Total:* ${formatRupiah(totalHarga)}\n\n` +
      `*Data Pemesan:*\n` +
      `- Nama: ${namaPemesan.trim()}\n` +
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
    <div className="min-vh-100 bg-light pb-5">
      {/* Header Katalog Publik */}
      <Navbar bg="success" variant="dark" className="shadow-sm mb-4 sticky-top">
        <Container>
          <Navbar.Brand className="fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-shop fs-4"></i>
            <span>Katalog Toko Pakan Winata Jaya</span>
          </Navbar.Brand>

          <div className="d-flex align-items-center gap-2">
            <Button
              variant="warning"
              size="sm"
              className="fw-semibold position-relative"
              onClick={() => setShowCart(true)}
            >
              <i className="bi bi-cart3 me-1"></i> Keranjang
              {totalItem > 0 && (
                <Badge bg="danger" pill className="ms-1">
                  {totalItem}
                </Badge>
              )}
            </Button>
            <Button as={Link} to="/login" variant="outline-light" size="sm">
              <i className="bi bi-box-arrow-in-right me-1"></i> Login Admin
            </Button>
          </div>
        </Container>
      </Navbar>

      <Container>
        {/* Banner & Filter */}
        <Card className="border-0 shadow-sm p-3 p-md-4 mb-4">
          <Row className="align-items-center g-3">
            <Col lg={5}>
              <h4 className="fw-bold mb-1">Pesan Pakan Hewan Online</h4>
              <p className="text-muted small mb-0">
                Cek ketersediaan stok pakan ayam, burung, dan kucing lalu pesan langsung via WhatsApp.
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

        {/* Grid Produk */}
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="success" />
            <p className="text-muted small mt-2">Memuat katalog pakan...</p>
          </div>
        ) : filteredProduk.length === 0 ? (
          <Card className="border-0 shadow-sm p-5 text-center text-muted">
            Produk pakan tidak ditemukan.
          </Card>
        ) : (
          <Row className="g-3">
            {filteredProduk.map((item) => {
              const habis = item.stok <= 0
              const itemDiKeranjang = keranjang.find((k) => k.id === item.id)

              return (
                <Col key={item.id} sm={6} md={4} lg={3}>
                  <Card className="h-100 border-0 shadow-sm">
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
                      <div className="text-success fw-bold fs-5 mb-3">
                        {formatRupiah(item.harga_jual)}{' '}
                        <span className="text-muted fw-normal fs-6">/ {item.satuan}</span>
                      </div>

                      <div className="mt-auto">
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