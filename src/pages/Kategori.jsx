import { useState, useEffect } from 'react'
import { Container, Card, Table, Button, Modal, Form, Badge, Spinner, Row, Col } from 'react-bootstrap'
import { supabase } from '../supabaseClient'

export default function Kategori() {
  const [kategoriList, setKategoriList] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [filterTipe, setFilterTipe] = useState('Semua')

  // State Modal Tambah / Edit
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [namaKategori, setNamaKategori] = useState('')
  const [tipe, setTipe] = useState('Pemasukan')

  // State Modal Konfirmasi Hapus
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const fetchKategori = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('kategori')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setKategoriList(data)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchKategori()
  }, [])

  const handleOpenAdd = () => {
    setEditId(null)
    setNamaKategori('')
    setTipe('Pemasukan')
    setShowModal(true)
  }

  const handleOpenEdit = (item) => {
    setEditId(item.id)
    setNamaKategori(item.nama_kategori)
    setTipe(item.tipe)
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    if (editId) {
      await supabase
        .from('kategori')
        .update({ nama_kategori: namaKategori, tipe })
        .eq('id', editId)
    } else {
      await supabase
        .from('kategori')
        .insert([{ nama_kategori: namaKategori, tipe }])
    }

    setSubmitting(false)
    setShowModal(false)
    fetchKategori()
  }

  const handleConfirmDelete = (item) => {
    setDeleteTarget(item)
    setShowDeleteModal(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSubmitting(true)
    await supabase.from('kategori').delete().eq('id', deleteTarget.id)
    setSubmitting(false)
    setShowDeleteModal(false)
    setDeleteTarget(null)
    fetchKategori()
  }

  const filteredKategori = kategoriList.filter((item) =>
    filterTipe === 'Semua' ? true : item.tipe === filterTipe
  )

  return (
    <Container className="pb-5">
      <Card className="card-modern p-3 p-md-4">
        <Row className="align-items-center mb-3 g-2">
          <Col>
            <h4 className="fw-bold mb-0">Kelola Kategori</h4>
            <small className="text-muted">Atur kategori pemasukan penjualan dan pengeluaran toko</small>
          </Col>
          <Col xs="auto">
            <Button variant="success" onClick={handleOpenAdd}>
              <i className="bi bi-plus-lg me-1"></i> Tambah Kategori
            </Button>
          </Col>
        </Row>

        <Row className="mb-3">
          <Col md={4}>
            <Form.Select value={filterTipe} onChange={(e) => setFilterTipe(e.target.value)}>
              <option value="Semua">Semua Tipe Kategori</option>
              <option value="Pemasukan">Pemasukan</option>
              <option value="Pengeluaran">Pengeluaran</option>
            </Form.Select>
          </Col>
        </Row>

        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="success" />
            <p className="text-muted small mt-2 mb-0">Memuat data kategori...</p>
          </div>
        ) : (
          <Table responsive hover className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: '60px' }}>No</th>
                <th>Nama Kategori</th>
                <th>Tipe</th>
                <th className="text-center" style={{ width: '170px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredKategori.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center text-muted py-4">
                    Belum ada data kategori. Klik tombol "+ Tambah Kategori" untuk memulai.
                  </td>
                </tr>
              ) : (
                filteredKategori.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td className="fw-semibold">{item.nama_kategori}</td>
                    <td>
                      <Badge bg={item.tipe === 'Pemasukan' ? 'success' : 'danger'}>
                        {item.tipe}
                      </Badge>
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
                ))
              )}
            </tbody>
          </Table>
        )}
      </Card>

      {/* Modal Tambah / Edit Kategori */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5">
            {editId ? 'Edit Kategori' : 'Tambah Kategori Baru'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSave}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Nama Kategori</Form.Label>
              <Form.Control
                type="text"
                placeholder="Misal: Penjualan Pakan, Kulakan Agen, Listrik"
                value={namaKategori}
                onChange={(e) => setNamaKategori(e.target.value)}
                required
              />
            </Form.Group>
            <Form.Group>
              <Form.Label className="fw-semibold small">Tipe</Form.Label>
              <Form.Select value={tipe} onChange={(e) => setTipe(e.target.value)}>
                <option value="Pemasukan">Pemasukan</option>
                <option value="Pengeluaran">Pengeluaran</option>
              </Form.Select>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Batal
            </Button>
            <Button variant="success" type="submit" disabled={submitting}>
              {submitting ? <Spinner animation="border" size="sm" /> : 'Simpan'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold fs-5 text-danger">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Konfirmasi Hapus
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Apakah Anda yakin ingin menghapus kategori{' '}
          <strong>{deleteTarget?.nama_kategori}</strong>? Data yang sudah dihapus tidak dapat dikembalikan.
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