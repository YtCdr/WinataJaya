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
} from 'react-bootstrap'
import { supabase } from '../supabaseClient'

export default function StokPakan() {
  const [pakanList, setPakanList] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // State Pencarian & Filter
  const [search, setSearch] = useState('')
  const [filterHewan, setFilterHewan] = useState('Semua')
  const [onlyLowStock, setOnlyLowStock] = useState(false)

  // State Form Tambah / Edit
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [namaPakan, setNamaPakan] = useState('')
  const [jenisHewan, setJenisHewan] = useState('Ayam')
  const [satuan, setSatuan] = useState('Kg')
  const [hargaJual, setHargaJual] = useState('')
  const [stok, setStok] = useState('')
  const [batasStokTipis, setBatasStokTipis] = useState(5)

  // State Modal Konfirmasi Hapus
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const fetchPakan = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('produk_pakan')
      .select('*')
      .order('nama_pakan', { ascending: true })

    if (!error && data) {
      setPakanList(data)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchPakan()
  }, [])

  const handleOpenAdd = () => {
    setEditId(null)
    setNamaPakan('')
    setJenisHewan('Ayam')
    setSatuan('Kg')
    setHargaJual('')
    setStok('')
    setBatasStokTipis(5)
    setShowModal(true)
  }

  const handleOpenEdit = (item) => {
    setEditId(item.id)
    setNamaPakan(item.nama_pakan)
    setJenisHewan(item.jenis_hewan)
    setSatuan(item.satuan)
    setHargaJual(item.harga_jual)
    setStok(item.stok)
    setBatasStokTipis(item.batas_stok_tipis)
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    const payload = {
      nama_pakan: namaPakan,
      jenis_hewan: jenisHewan,
      satuan,
      harga_jual: Number(hargaJual),
      stok: Number(stok),
      batas_stok_tipis: Number(batasStokTipis),
    }

    if (editId) {
      await supabase.from('produk_pakan').update(payload).eq('id', editId)
    } else {
      await supabase.from('produk_pakan').insert([payload])
    }

    setSubmitting(false)
    setShowModal(false)
    fetchPakan()
  }

  const handleConfirmDelete = (item) => {
    setDeleteTarget(item)
    setShowDeleteModal(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSubmitting(true)
    await supabase.from('produk_pakan').delete().eq('id', deleteTarget.id)
    setSubmitting(false)
    setShowDeleteModal(false)
    setDeleteTarget(null)
    fetchPakan()
  }

  // Logika filter pencarian, kategori hewan, dan stok menipis
  const filteredPakan = pakanList.filter((item) => {
    const matchSearch = item.nama_pakan.toLowerCase().includes(search.toLowerCase())
    const matchHewan = filterHewan === 'Semua' || item.jenis_hewan === filterHewan
    const matchLowStock = !onlyLowStock || item.stok <= item.batas_stok_tipis
    return matchSearch && matchHewan && matchLowStock
  })

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka)
  }

  const getBadgeHewan = (hewan) => {
    if (hewan === 'Ayam') return 'warning'
    if (hewan === 'Burung') return 'info'
    if (hewan === 'Kucing') return 'primary'
    return 'secondary'
  }

  return (
    <Container className="pb-5">
      <Card className="card-modern p-3 p-md-4">
        <Row className="align-items-center mb-3 g-2">
          <Col>
            <h4 className="fw-bold mb-0">Daftar Harga & Stok Pakan</h4>
            <small className="text-muted">
              Kelola data pakan ayam, burung, dan kucing beserta peringatan stok menipis
            </small>
          </Col>
          <Col xs="auto">
            <Button variant="success" onClick={handleOpenAdd}>
              <i className="bi bi-plus-lg me-1"></i> Tambah Pakan
            </Button>
          </Col>
        </Row>

        {/* Baris Pencarian & Filter */}
        <Row className="g-2 mb-3 align-items-center">
          <Col md={5}>
            <InputGroup>
              <InputGroup.Text className="bg-white">
                <i className="bi bi-search text-muted"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Cari nama pakan (misal: Pur 511, Whiskas, Milet)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </InputGroup>
          </Col>
          <Col md={3}>
            <Form.Select value={filterHewan} onChange={(e) => setFilterHewan(e.target.value)}>
              <option value="Semua">Semua Jenis Hewan</option>
              <option value="Ayam">Pakan Ayam</option>
              <option value="Burung">Pakan Burung</option>
              <option value="Kucing">Pakan Kucing</option>
              <option value="Lainnya">Lainnya</option>
            </Form.Select>
          </Col>
          <Col md={4}>
            <Form.Check
              type="switch"
              id="filter-stok-tipis"
              label="Tampilkan hanya stok menipis / habis"
              checked={onlyLowStock}
              onChange={(e) => setOnlyLowStock(e.target.checked)}
              className="fw-semibold text-danger small"
            />
          </Col>
        </Row>

        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="success" />
            <p className="text-muted small mt-2 mb-0">Memuat data stok pakan...</p>
          </div>
        ) : (
          <Table responsive hover className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: '50px' }}>No</th>
                <th>Nama Pakan</th>
                <th>Kategori Hewan</th>
                <th>Harga Jual</th>
                <th>Sisa Stok</th>
                <th>Status Stok</th>
                <th className="text-center" style={{ width: '165px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredPakan.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">
                    Data pakan tidak ditemukan.
                  </td>
                </tr>
              ) : (
                filteredPakan.map((item, index) => {
                  const isHabis = item.stok === 0
                  const isTipis = item.stok > 0 && item.stok <= item.batas_stok_tipis
                  return (
                    <tr key={item.id}>
                      <td>{index + 1}</td>
                      <td className="fw-semibold">{item.nama_pakan}</td>
                      <td>
                        <Badge bg={getBadgeHewan(item.jenis_hewan)} text={item.jenis_hewan === 'Ayam' || item.jenis_hewan === 'Burung' ? 'dark' : 'white'}>
                          {item.jenis_hewan}
                        </Badge>
                      </td>
                      <td className="fw-semibold text-success">
                        {formatRupiah(item.harga_jual)}{' '}
                        <span className="text-muted fw-normal small">/ {item.satuan}</span>
                      </td>
                      <td className="fw-bold">
                        {item.stok} {item.satuan}
                      </td>
                      <td>
                        {isHabis ? (
                          <Badge bg="danger">Stok Habis</Badge>
                        ) : isTipis ? (
                          <Badge bg="warning" text="dark">
                            <i className="bi bi-exclamation-circle me-1"></i>Stok Menipis
                          </Badge>
                        ) : (
                          <Badge bg="success">Tersedia</Badge>
                        )}
                      </td>
                      <td className="text-center">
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
                  )
                })
              )}
            </tbody>
          </Table>
        )}
      </Card>

      {/* Modal Tambah / Edit Pakan */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5">
            {editId ? 'Edit Data Pakan' : 'Tambah Data Pakan Baru'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSave}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Nama Pakan / Produk</Form.Label>
              <Form.Control
                type="text"
                placeholder="Misal: Pur Ayam 511, Milet Putih, Bolt Tuna"
                value={namaPakan}
                onChange={(e) => setNamaPakan(e.target.value)}
                required
              />
            </Form.Group>

            <Row className="g-2 mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Jenis Hewan</Form.Label>
                  <Form.Select value={jenisHewan} onChange={(e) => setJenisHewan(e.target.value)}>
                    <option value="Ayam">Ayam</option>
                    <option value="Burung">Burung</option>
                    <option value="Kucing">Kucing</option>
                    <option value="Lainnya">Lainnya</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Satuan Jual</Form.Label>
                  <Form.Select value={satuan} onChange={(e) => setSatuan(e.target.value)}>
                    <option value="Kg">Kg (Eceran)</option>
                    <option value="Bungkus">Bungkus / Kemasan</option>
                    <option value="Karung">Karung / Sak</option>
                    <option value="Botol">Botol (Vitamin)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Harga Jual (Rp)</Form.Label>
              <Form.Control
                type="number"
                min="0"
                placeholder="Contoh: 12000"
                value={hargaJual}
                onChange={(e) => setHargaJual(e.target.value)}
                required
              />
            </Form.Group>

            <Row className="g-2">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Jumlah Stok Saat Ini</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    placeholder="Contoh: 20"
                    value={stok}
                    onChange={(e) => setStok(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Batas Peringatan Tipis</Form.Label>
                  <Form.Control
                    type="number"
                    min="1"
                    value={batasStokTipis}
                    onChange={(e) => setBatasStokTipis(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Batal
            </Button>
            <Button variant="success" type="submit" disabled={submitting}>
              {submitting ? <Spinner animation="border" size="sm" /> : 'Simpan Data'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5 text-danger">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Konfirmasi Hapus Pakan
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Apakah Anda yakin ingin menghapus data pakan{' '}
          <strong>{deleteTarget?.nama_pakan}</strong>?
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