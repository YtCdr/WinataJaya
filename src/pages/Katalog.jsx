import { useState, useEffect } from 'react'
import { Container, Row, Col, Card, Button, Badge, Form, InputGroup, Spinner, Offcanvas, ListGroup, Navbar, Modal, } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

// SESUAIKAN DATA WHATSAPP & GOPAY TOKO ANDA
const NOMOR_WA_TOKO = '6285138759856'
const NOMOR_GOPAY_TOKO = '085138759856'
const NAMA_AKUN_GOPAY = 'Toko Pakan Winata Jaya'

export default function Katalog() {
  const navigate = useNavigate()
  const [produkList, setProdukList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterHewan, setFilterHewan] = useState('Semua')

  // State Data Pembeli yang Login
  const [pembeliAktif, setPembeliAktif] = useState(null)

  // State Modal Perbesar Foto Produk
  const [previewProduk, setPreviewProduk] = useState(null)

  // State Keranjang, Pengambilan & Pembayaran
  const [keranjang, setKeranjang] = useState([])
  const [showCart, setShowCart] = useState(false)
  const [namaPemesan, setNamaPemesan] = useState('')
  const [metodeAmbil, setMetodeAmbil] = useState('Ambil di Toko')
  const [alamatCatatan, setAlamatCatatan] = useState('')
  const [metodeBayar, setMetodeBayar] = useState('QRIS')
  const [copiedGopay, setCopiedGopay] = useState(false)
  const [qrisError, setQrisError] = useState(false)

  useEffect(() => {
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

  // Salin nomor GoPay ke clipboard
  const handleCopyGopay = () => {
    navigator.clipboard.writeText(NOMOR_GOPAY_TOKO)
    setCopiedGopay(true)
    setTimeout(() => setCopiedGopay(false), 2000)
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

  const isDelivery = metodeAmbil === 'Antar ke Alamat'

  // Kirim pesanan & info pembayaran ke WhatsApp
  const handlePesanWhatsApp = (e) => {
    e.preventDefault()
    if (keranjang.length === 0) return

    if (!namaPemesan.trim()) {
      alert('Silakan isi nama pemesan terlebih dahulu.')
      return
    }

    if (isDelivery && !alamatCatatan.trim()) {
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

    let detailBayar = 'QRIS Toko Pakan Winata Jaya'
    let catatanBayar = '\n\n_(Berikut saya lampirkan bukti pembayaran QRIS)_'

    if (metodeBayar === 'Transfer GoPay') {
      detailBayar = `Transfer GoPay (${NOMOR_GOPAY_TOKO})`
      catatanBayar = '\n\n_(Berikut saya lampirkan bukti transfer GoPay)_'
    } else if (metodeBayar === 'Tunai') {
      if (isDelivery) {
        detailBayar = 'COD (Bayar Tunai di Tempat saat Diantar)'
        catatanBayar = '\n\n_(Pembayaran tunai COD saat pesanan diantar ke alamat)_'
      } else {
        detailBayar = 'Cash (Bayar Tunai di Toko)'
        catatanBayar = '\n\n_(Pembayaran tunai langsung di toko saat pengambilan barang)_'
      }
    }

    const pesan =
      `Halo *Toko Pakan Winata Jaya*, saya ingin memesan pakan:\n\n` +
      `*Daftar Pesanan:*\n${daftarItemTeks}\n\n` +
      `*Total Pembayaran:* ${formatRupiah(totalHarga)}\n` +
      `*Metode Pembayaran:* ${detailBayar}\n\n` +
      `*Data Pemesan:*\n` +
      `- Nama: ${namaPemesan.trim()}${infoWaPembeli}\n` +
      `- Pengambilan: ${metodeAmbil}\n` +
      `- Alamat / Catatan: ${alamatCatatan.trim() || '-'}` +
      catatanBayar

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
        {/* Banner Toko Pakan Winata Jaya */}
        <Card className="border-0 shadow-sm overflow-hidden mb-3 rounded-4">
          <img
            src="/banner-toko.jpg"
            alt="Banner Toko Pakan Winata Jaya"
            className="w-100 d-block"
            style={{ height: 'auto', objectFit: 'contain' }}
          />
        </Card>

        {/* Pencarian & Filter */}
        <Card className="border-0 shadow-sm p-3 p-md-4 mb-4 rounded-4">
          <Row className="align-items-center g-3">
            <Col lg={5}>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="fw-bold mb-0">Pesan Pakan Hewan Online</h5>
                {pembeliAktif && (
                  <Badge bg="success" className="fw-normal">
                    Halo, {pembeliAktif.nama}
                  </Badge>
                )}
              </div>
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
                    {/* Foto Produk Full Tanpa Terpotong */}
                    {item.foto_url ? (
                      <div
                        className="bg-white border-bottom d-flex align-items-center justify-content-center p-2 position-relative"
                        style={{ height: '210px', cursor: 'zoom-in' }}
                        onClick={() => setPreviewProduk(item)}
                        title="Klik untuk memperbesar gambar"
                      >
                        <img
                          src={item.foto_url}
                          alt={item.nama_pakan}
                          style={{
                            maxHeight: '100%',
                            maxWidth: '100%',
                            width: 'auto',
                            height: 'auto',
                            objectFit: 'contain',
                          }}
                        />
                        <span
                          className="position-absolute bottom-0 end-0 m-2 badge bg-dark bg-opacity-50 fw-normal"
                          style={{ fontSize: '0.7rem' }}
                        >
                          <i className="bi bi-zoom-in me-1"></i>Perbesar
                        </span>
                      </div>
                    ) : (
                      <div
                        className="bg-light d-flex flex-column align-items-center justify-content-center text-muted border-bottom"
                        style={{ height: '180px' }}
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

      {/* Modal Preview Gambar Produk Ukuran Penuh */}
      <Modal show={!!previewProduk} onHide={() => setPreviewProduk(null)} centered size="md">
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-6">{previewProduk?.nama_pakan}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center bg-light p-3">
          {previewProduk?.foto_url && (
            <img
              src={previewProduk.foto_url}
              alt={previewProduk.nama_pakan}
              className="img-fluid rounded"
              style={{ maxHeight: '70vh', objectFit: 'contain' }}
            />
          )}
          {previewProduk?.deskripsi && (
            <p className="text-muted small mt-3 mb-0">{previewProduk.deskripsi}</p>
          )}
        </Modal.Body>
      </Modal>

      {/* Panel Keranjang, Pembayaran (QRIS / GoPay / Cash-COD) & Checkout WhatsApp */}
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
                <span>Total Bayar</span>
                <span className="text-success">{formatRupiah(totalHarga)}</span>
              </div>

              <Form onSubmit={handlePesanWhatsApp}>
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
                    {isDelivery ? (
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
                      isDelivery
                        ? 'Wajib isi alamat lengkap pengiriman...'
                        : 'Catatan tambahan jika ada (opsional)...'
                    }
                    value={alamatCatatan}
                    onChange={(e) => setAlamatCatatan(e.target.value)}
                    required={isDelivery}
                  />
                </Form.Group>

                {/* Pilihan Metode Pembayaran: QRIS, Transfer GoPay, atau Cash / COD */}
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">
                    Metode Pembayaran <span className="text-danger">*</span>
                  </Form.Label>
                  <Row className="g-1 mb-2">
                    <Col xs={4}>
                      <Button
                        type="button"
                        size="sm"
                        variant={metodeBayar === 'QRIS' ? 'success' : 'outline-secondary'}
                        className="w-100 fw-semibold px-1"
                        onClick={() => setMetodeBayar('QRIS')}
                      >
                        <i className="bi bi-qr-code-scan me-1"></i>QRIS
                      </Button>
                    </Col>
                    <Col xs={4}>
                      <Button
                        type="button"
                        size="sm"
                        variant={metodeBayar === 'Transfer GoPay' ? 'primary' : 'outline-secondary'}
                        className="w-100 fw-semibold px-1"
                        onClick={() => setMetodeBayar('Transfer GoPay')}
                      >
                        <i className="bi bi-wallet2 me-1"></i>GoPay
                      </Button>
                    </Col>
                    <Col xs={4}>
                      <Button
                        type="button"
                        size="sm"
                        variant={metodeBayar === 'Tunai' ? 'warning' : 'outline-secondary'}
                        className="w-100 fw-semibold px-1"
                        onClick={() => setMetodeBayar('Tunai')}
                      >
                        <i className="bi bi-cash-stack me-1"></i>
                        {isDelivery ? 'COD' : 'Cash'}
                      </Button>
                    </Col>
                  </Row>

                  {/* Detail Pembayaran Sesuai Pilihan */}
                  {metodeBayar === 'QRIS' && (
                    <div className="p-3 bg-light rounded-3 border text-center">
                      <div className="small fw-bold text-success mb-1">
                        Scan QRIS {NAMA_AKUN_GOPAY}
                      </div>
                      <div className="small text-muted mb-2">
                        Nominal: <strong className="text-dark">{formatRupiah(totalHarga)}</strong>
                      </div>

                      {!qrisError ? (
                        <img
                          src="/qris-toko.jpg"
                          alt="QRIS Toko Pakan Winata Jaya"
                          className="img-fluid rounded border bg-white p-1 mx-auto d-block"
                          style={{ maxWidth: '210px', objectFit: 'contain' }}
                          onError={() => setQrisError(true)}
                        />
                      ) : (
                        <div className="p-3 bg-white rounded border text-muted small">
                          <i className="bi bi-qr-code fs-1 d-block mb-1 text-success"></i>
                          Simpan gambar kode QRIS Anda di folder{' '}
                          <code>public/qris-toko.jpg</code> agar tampil di sini.
                        </div>
                      )}

                      <div className="text-muted mt-2" style={{ fontSize: '0.75rem' }}>
                        Silakan simpan/screenshot bukti bayar QRIS lalu kirimkan di chat WhatsApp.
                      </div>
                    </div>
                  )}

                  {metodeBayar === 'Transfer GoPay' && (
                    <div className="p-3 bg-light rounded-3 border">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="badge bg-primary">GoPay Transfer</span>
                        <span className="small text-muted">
                          Total: <strong className="text-dark">{formatRupiah(totalHarga)}</strong>
                        </span>
                      </div>
                      <div className="small text-muted mt-2">Nomor GoPay Tujuan:</div>
                      <div className="d-flex align-items-center justify-content-between bg-white p-2 rounded border mt-1">
                        <div>
                          <div className="fw-bold fs-6 text-dark">{NOMOR_GOPAY_TOKO}</div>
                          <div className="small text-muted">a.n. {NAMA_AKUN_GOPAY}</div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={copiedGopay ? 'success' : 'outline-primary'}
                          onClick={handleCopyGopay}
                        >
                          <i className={`bi ${copiedGopay ? 'bi-check2' : 'bi-clipboard'} me-1`}></i>
                          {copiedGopay ? 'Tersalin' : 'Salin'}
                        </Button>
                      </div>
                      <div className="text-muted mt-2" style={{ fontSize: '0.75rem' }}>
                        Transfer sesuai nominal total, lalu kirim bukti transfer via WhatsApp.
                      </div>
                    </div>
                  )}

                  {metodeBayar === 'Tunai' && (
                    <div className="p-3 bg-light rounded-3 border">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <Badge bg="warning" text="dark">
                          <i className="bi bi-cash-coin me-1"></i>
                          {isDelivery ? 'COD (Bayar di Tempat)' : 'Cash (Bayar di Toko)'}
                        </Badge>
                        <span className="small text-muted">
                          Total: <strong className="text-dark">{formatRupiah(totalHarga)}</strong>
                        </span>
                      </div>
                      <div className="small text-dark">
                        {isDelivery
                          ? 'Pembayaran dilakukan secara tunai langsung kepada kurir saat pesanan pakan diantar tiba di alamat Anda.'
                          : 'Pembayaran dilakukan secara tunai langsung di kasir Toko Pakan Winata Jaya saat Anda mengambil pesanan.'}
                      </div>
                      <div className="text-muted mt-2" style={{ fontSize: '0.75rem' }}>
                        Mohon siapkan uang tunai sesuai nominal pesanan.
                      </div>
                    </div>
                  )}
                </Form.Group>

                <Button variant="success" type="submit" className="w-100 fw-semibold">
                  <i className="bi bi-whatsapp me-2"></i>Konfirmasi & Kirim via WhatsApp
                </Button>
              </Form>
            </>
          )}
        </Offcanvas.Body>
      </Offcanvas>
    </div>
  )
}