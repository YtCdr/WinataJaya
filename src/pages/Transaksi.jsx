import { useState, useEffect } from 'react'
import {
  Container,
  Card,
  Table,
  Button,
  Modal,
  Form,
  Badge,
  Spinner,
  Row,
  Col,
  InputGroup,
  Alert,
} from 'react-bootstrap'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { supabase } from '../supabaseClient'

export default function Transaksi() {
  const [transaksiList, setTransaksiList] = useState([])
  const [kategoriList, setKategoriList] = useState([])
  const [produkList, setProdukList] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  // State Pencarian & Filter
  const [search, setSearch] = useState('')
  const [filterTipe, setFilterTipe] = useState('Semua')

  // State Form Modal Tambah / Edit
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0])
  const [tipe, setTipe] = useState('Pemasukan')
  const [kategoriId, setKategoriId] = useState('')
  const [produkId, setProdukId] = useState('')
  const [jumlahItem, setJumlahItem] = useState(1)
  const [nominal, setNominal] = useState('')
  const [metodePembayaran, setMetodePembayaran] = useState('Cash')
  const [keterangan, setKeterangan] = useState('')
  const [fileBukti, setFileBukti] = useState(null)
  const [existingBuktiUrl, setExistingBuktiUrl] = useState('')

  // State Modal Lihat Struk & Konfirmasi Hapus
  const [previewStruk, setPreviewStruk] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const fetchAllData = async () => {
    setLoading(true)

    const [trxRes, katRes, prodRes] = await Promise.all([
      supabase
        .from('transaksi')
        .select('*, kategori(nama_kategori), produk_pakan(nama_pakan, satuan)')
        .order('tanggal', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('kategori').select('*').order('nama_kategori', { ascending: true }),
      supabase.from('produk_pakan').select('*').order('nama_pakan', { ascending: true }),
    ])

    if (!trxRes.error && trxRes.data) setTransaksiList(trxRes.data)
    if (!katRes.error && katRes.data) setKategoriList(katRes.data)
    if (!prodRes.error && prodRes.data) setProdukList(prodRes.data)

    setLoading(false)
  }

  useEffect(() => {
    fetchAllData()
  }, [])

  // Otomatis hitung nominal saat produk pakan & jumlah item dipilih pada transaksi Pemasukan
  const handleProdukChange = (selectedId) => {
    setProdukId(selectedId)
    if (selectedId) {
      const prod = produkList.find((p) => String(p.id) === String(selectedId))
      if (prod && tipe === 'Pemasukan') {
        setNominal(prod.harga_jual * Number(jumlahItem || 1))
      }
    }
  }

  const handleJumlahChange = (qty) => {
    setJumlahItem(qty)
    if (produkId && tipe === 'Pemasukan') {
      const prod = produkList.find((p) => String(p.id) === String(produkId))
      if (prod) {
        setNominal(prod.harga_jual * Number(qty || 1))
      }
    }
  }

  const handleOpenAdd = () => {
    setEditId(null)
    setFormError('')
    setTanggal(new Date().toISOString().split('T')[0])
    setTipe('Pemasukan')
    setKategoriId('')
    setProdukId('')
    setJumlahItem(1)
    setNominal('')
    setMetodePembayaran('Cash')
    setKeterangan('')
    setFileBukti(null)
    setExistingBuktiUrl('')
    setShowModal(true)
  }

  const handleOpenEdit = (item) => {
    setEditId(item.id)
    setFormError('')
    setTanggal(item.tanggal)
    setTipe(item.tipe)
    setKategoriId(item.kategori_id || '')
    setProdukId(item.produk_id || '')
    setJumlahItem(item.jumlah_item || 1)
    setNominal(item.nominal)
    setMetodePembayaran(item.metode_pembayaran)
    setKeterangan(item.keterangan || '')
    setFileBukti(null)
    setExistingBuktiUrl(item.bukti_url || '')
    setShowModal(true)
  }

  const uploadBuktiFoto = async (file) => {
    const fileExt = file.name.split('.').pop()
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('bukti-transaksi')
      .upload(fileName, file)

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from('bukti-transaksi').getPublicUrl(fileName)
    return data.publicUrl
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)

    try {
      // Validasi stok jika transaksi baru dikaitkan dengan produk pakan
      const selectedProduk = produkId
        ? produkList.find((p) => String(p.id) === String(produkId))
        : null

      if (!editId && selectedProduk && tipe === 'Pemasukan') {
        if (Number(jumlahItem) > selectedProduk.stok) {
          setFormError(
            `Stok ${selectedProduk.nama_pakan} tidak mencukupi (sisa stok: ${selectedProduk.stok} ${selectedProduk.satuan}).`
          )
          setSubmitting(false)
          return
        }
      }

      // Upload foto nota/struk jika ada file baru dipilih
      let buktiUrl = existingBuktiUrl
      if (fileBukti) {
        buktiUrl = await uploadBuktiFoto(fileBukti)
      }

      const payload = {
        tanggal,
        tipe,
        kategori_id: kategoriId ? Number(kategoriId) : null,
        produk_id: produkId ? Number(produkId) : null,
        jumlah_item: produkId ? Number(jumlahItem) : 1,
        nominal: Number(nominal),
        metode_pembayaran: metodePembayaran,
        keterangan,
        bukti_url: buktiUrl || null,
      }

      if (editId) {
        const { error } = await supabase.from('transaksi').update(payload).eq('id', editId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('transaksi').insert([payload])
        if (error) throw error

        // Otomatis kurangi stok (jika Pemasukan/Penjualan) atau tambah stok (jika Pengeluaran/Kulakan)
        if (selectedProduk) {
          const stokBaru =
            tipe === 'Pemasukan'
              ? selectedProduk.stok - Number(jumlahItem)
              : selectedProduk.stok + Number(jumlahItem)

          await supabase
            .from('produk_pakan')
            .update({ stok: Math.max(0, stokBaru) })
            .eq('id', selectedProduk.id)
        }
      }

      setShowModal(false)
      fetchAllData()
    } catch (err) {
      setFormError('Gagal menyimpan transaksi: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmDelete = (item) => {
    setDeleteTarget(item)
    setShowDeleteModal(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSubmitting(true)

    // Kembalikan stok produk jika transaksi yang dihapus terhubung dengan produk pakan
    if (deleteTarget.produk_id) {
      const prod = produkList.find((p) => p.id === deleteTarget.produk_id)
      if (prod) {
        const stokPulih =
          deleteTarget.tipe === 'Pemasukan'
            ? prod.stok + (deleteTarget.jumlah_item || 1)
            : prod.stok - (deleteTarget.jumlah_item || 1)

        await supabase
          .from('produk_pakan')
          .update({ stok: Math.max(0, stokPulih) })
          .eq('id', prod.id)
      }
    }

    await supabase.from('transaksi').delete().eq('id', deleteTarget.id)
    setSubmitting(false)
    setShowDeleteModal(false)
    setDeleteTarget(null)
    fetchAllData()
  }

  // Filter data transaksi berdasarkan pencarian & tipe
  const filteredTransaksi = transaksiList.filter((item) => {
    const matchTipe = filterTipe === 'Semua' || item.tipe === filterTipe
    const keyword = search.toLowerCase()
    const matchSearch =
      (item.keterangan || '').toLowerCase().includes(keyword) ||
      (item.kategori?.nama_kategori || '').toLowerCase().includes(keyword) ||
      (item.produk_pakan?.nama_pakan || '').toLowerCase().includes(keyword)
    return matchTipe && matchSearch
  })

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka)
  }

  // Ekspor Laporan ke PDF
  const handleExportPDF = () => {
    const doc = new jsPDF()
    doc.setFontSize(15)
    doc.text('Laporan Keuangan & Transaksi - Toko Pakan Hewan', 14, 18)
    doc.setFontSize(10)
    doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')}`, 14, 25)

    const tableRows = filteredTransaksi.map((item, idx) => [
      idx + 1,
      item.tanggal,
      item.kategori?.nama_kategori || '-',
      item.produk_pakan
        ? `${item.produk_pakan.nama_pakan} (${item.jumlah_item} ${item.produk_pakan.satuan})`
        : item.keterangan || '-',
      item.metode_pembayaran,
      item.tipe,
      formatRupiah(item.nominal),
    ])

    autoTable(doc, {
      startY: 32,
      head: [['No', 'Tanggal', 'Kategori', 'Produk / Keterangan', 'Metode', 'Tipe', 'Nominal']],
      body: tableRows,
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [25, 135, 84] },
    })

    doc.save('laporan-transaksi-toko-pakan.pdf')
  }

  const kategoriSesuaiTipe = kategoriList.filter((k) => k.tipe === tipe)

  return (
    <Container className="pb-5">
      <Card className="card-modern p-3 p-md-4">
        <Row className="align-items-center mb-3 g-2">
          <Col>
            <h4 className="fw-bold mb-0">Kelola Transaksi</h4>
            <small className="text-muted">
              Catat penjualan pakan, pengeluaran kulakan agen, dan arsip foto nota
            </small>
          </Col>
          <Col xs="auto" className="d-flex gap-2">
            <Button
              variant="outline-danger"
              onClick={handleExportPDF}
              disabled={filteredTransaksi.length === 0}
            >
              <i className="bi bi-file-earmark-pdf me-1"></i> Ekspor PDF
            </Button>
            <Button variant="success" onClick={handleOpenAdd}>
              <i className="bi bi-plus-lg me-1"></i> Catat Transaksi
            </Button>
          </Col>
        </Row>

        {/* Pencarian & Filter */}
        <Row className="g-2 mb-3">
          <Col md={6}>
            <InputGroup>
              <InputGroup.Text className="bg-white">
                <i className="bi bi-search text-muted"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Cari keterangan, nama pakan, atau kategori..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </InputGroup>
          </Col>
          <Col md={3}>
            <Form.Select value={filterTipe} onChange={(e) => setFilterTipe(e.target.value)}>
              <option value="Semua">Semua Transaksi</option>
              <option value="Pemasukan">Pemasukan (Penjualan)</option>
              <option value="Pengeluaran">Pengeluaran (Kulakan/Biaya)</option>
            </Form.Select>
          </Col>
        </Row>

        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="success" />
            <p className="text-muted small mt-2 mb-0">Memuat riwayat transaksi...</p>
          </div>
        ) : (
          <Table responsive hover className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Produk / Keterangan</th>
                <th>Metode</th>
                <th>Tipe</th>
                <th>Jumlah</th>
                <th>Bukti</th>
                <th className="text-center" style={{ width: '160px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransaksi.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center text-muted py-4">
                    Belum ada transaksi tercatat. Klik "+ Catat Transaksi" untuk memulai.
                  </td>
                </tr>
              ) : (
                filteredTransaksi.map((item) => (
                  <tr key={item.id}>
                    <td className="text-nowrap">{item.tanggal}</td>
                    <td className="fw-semibold">{item.kategori?.nama_kategori || '-'}</td>
                    <td>
                      {item.produk_pakan ? (
                        <div>
                          <span className="fw-semibold text-dark">
                            {item.produk_pakan.nama_pakan}
                          </span>{' '}
                          <Badge bg="light" text="dark" className="border">
                            {item.jumlah_item} {item.produk_pakan.satuan}
                          </Badge>
                          {item.keterangan && (
                            <div className="text-muted small">{item.keterangan}</div>
                          )}
                        </div>
                      ) : (
                        <span>{item.keterangan || '-'}</span>
                      )}
                    </td>
                    <td>{item.metode_pembayaran}</td>
                    <td>
                      <Badge bg={item.tipe === 'Pemasukan' ? 'success' : 'danger'}>
                        {item.tipe}
                      </Badge>
                    </td>
                    <td
                      className={`fw-bold text-nowrap ${
                        item.tipe === 'Pemasukan' ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {formatRupiah(item.nominal)}
                    </td>
                    <td>
                      {item.bukti_url ? (
                        <Button
                          variant="outline-info"
                          size="sm"
                          onClick={() => setPreviewStruk(item.bukti_url)}
                        >
                          <i className="bi bi-image me-1"></i> Lihat Struk
                        </Button>
                      ) : (
                        <span className="text-muted small">Tidak ada</span>
                      )}
                    </td>
                    <td className="text-center text-nowrap">
                      <Button
                        variant="warning"
                        size="sm"
                        className="me-2 text-dark"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <i className="bi bi-pencil-square"></i> Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleConfirmDelete(item)}
                      >
                        <i className="bi bi-trash"></i> Hapus
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        )}
      </Card>

      {/* Modal Catat / Edit Transaksi */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5">
            {editId ? 'Edit Transaksi' : 'Catat Transaksi Baru'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSave}>
          <Modal.Body>
            {formError && <Alert variant="danger" className="py-2 small">{formError}</Alert>}

            <Row className="g-2 mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Tanggal</Form.Label>
                  <Form.Control
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Tipe Transaksi</Form.Label>
                  <Form.Select
                    value={tipe}
                    disabled={Boolean(editId)}
                    onChange={(e) => {
                      setTipe(e.target.value)
                      setKategoriId('')
                    }}
                  >
                    <option value="Pemasukan">Pemasukan (Penjualan)</option>
                    <option value="Pengeluaran">Pengeluaran (Kulakan/Biaya)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Kategori</Form.Label>
              <Form.Select
                value={kategoriId}
                onChange={(e) => setKategoriId(e.target.value)}
                required
              >
                <option value="">-- Pilih Kategori --</option>
                {kategoriSesuaiTipe.map((kat) => (
                  <option key={kat.id} value={kat.id}>
                    {kat.nama_kategori}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            {/* Pilihan Produk Pakan (Opsional untuk sinkronisasi stok) */}
            <Row className="g-2 mb-3">
              <Col md={8}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">
                    Produk Pakan <span className="text-muted fw-normal">(Opsional - Auto Stok)</span>
                  </Form.Label>
                  <Form.Select
                    value={produkId}
                    disabled={Boolean(editId)}
                    onChange={(e) => handleProdukChange(e.target.value)}
                  >
                    <option value="">-- Umum / Tanpa Produk Spesifik --</option>
                    {produkList.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.nama_pakan} (Stok: {prod.stok} {prod.satuan})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Qty / Jumlah</Form.Label>
                  <Form.Control
                    type="number"
                    min="1"
                    value={jumlahItem}
                    disabled={!produkId || Boolean(editId)}
                    onChange={(e) => handleJumlahChange(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row className="g-2 mb-3">
              <Col md={7}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Nominal Total (Rp)</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    placeholder="0"
                    value={nominal}
                    onChange={(e) => setNominal(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={5}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Metode Pembayaran</Form.Label>
                  <Form.Select
                    value={metodePembayaran}
                    onChange={(e) => setMetodePembayaran(e.target.value)}
                  >
                    <option value="Cash">Cash / Tunai</option>
                    <option value="Transfer">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Keterangan</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                placeholder="Catatan tambahan (misal: Nama pembeli atau nama agen supplier)"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
              />
            </Form.Group>

            <Form.Group>
              <Form.Label className="fw-semibold small">
                Bukti Foto Nota / Struk <span className="text-muted fw-normal">(Opsional)</span>
              </Form.Label>
              <Form.Control
                type="file"
                accept="image/*"
                onChange={(e) => setFileBukti(e.target.files[0])}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Batal
            </Button>
            <Button variant="success" type="submit" disabled={submitting}>
              {submitting ? <Spinner animation="border" size="sm" /> : 'Simpan Transaksi'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Preview Foto Struk */}
      <Modal show={Boolean(previewStruk)} onHide={() => setPreviewStruk(null)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5">Bukti Nota / Struk Transaksi</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center bg-light">
          {previewStruk && (
            <img
              src={previewStruk}
              alt="Bukti Struk"
              className="img-fluid rounded shadow-sm"
              style={{ maxHeight: '70vh' }}
            />
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setPreviewStruk(null)}>
            Tutup
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5 text-danger">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Konfirmasi Hapus Transaksi
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Apakah Anda yakin ingin menghapus transaksi sebesar{' '}
          <strong>{deleteTarget ? formatRupiah(deleteTarget.nominal) : ''}</strong>? Jika transaksi
          terkait produk pakan, jumlah stok akan otomatis dikembalikan.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Batal
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={submitting}>
            {submitting ? <Spinner animation="border" size="sm" /> : 'Ya, Hapus'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  )
}