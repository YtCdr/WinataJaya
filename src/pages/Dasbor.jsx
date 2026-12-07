import { useState, useEffect } from 'react'
import { Container, Row, Col, Card, Table, Badge, Spinner, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import { supabase } from '../supabaseClient'

ChartJS.register(ArcElement, Tooltip, Legend)

export default function Dasbor() {
  const [loading, setLoading] = useState(true)
  const [transaksiList, setTransaksiList] = useState([])
  const [produkList, setProdukList] = useState([])

  useEffect(() => {
    const fetchDasborData = async () => {
      setLoading(true)
      const [trxRes, prodRes] = await Promise.all([
        supabase.from('transaksi').select('*, kategori(nama_kategori)'),
        supabase.from('produk_pakan').select('*').order('stok', { ascending: true }),
      ])

      if (!trxRes.error && trxRes.data) setTransaksiList(trxRes.data)
      if (!prodRes.error && prodRes.data) setProdukList(prodRes.data)
      setLoading(false)
    }

    fetchDasborData()
  }, [])

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka)
  }

  // Hitung ringkasan keuangan
  const totalPemasukan = transaksiList
    .filter((t) => t.tipe === 'Pemasukan')
    .reduce((acc, cur) => acc + Number(cur.nominal), 0)

  const totalPengeluaran = transaksiList
    .filter((t) => t.tipe === 'Pengeluaran')
    .reduce((acc, cur) => acc + Number(cur.nominal), 0)

  const labaBersih = totalPemasukan - totalPengeluaran

  // Filter pakan yang stoknya menipis atau habis
  const pakanStokTipis = produkList.filter((p) => p.stok <= p.batas_stok_tipis)

  // Kelompokkan pengeluaran per kategori untuk Grafik Donat
  const pengeluaranPerKategori = {}
  transaksiList
    .filter((t) => t.tipe === 'Pengeluaran')
    .forEach((t) => {
      const namaKat = t.kategori?.nama_kategori || 'Lainnya'
      pengeluaranPerKategori[namaKat] = (pengeluaranPerKategori[namaKat] || 0) + Number(t.nominal)
    })

  const chartLabels = Object.keys(pengeluaranPerKategori)
  const chartValues = Object.values(pengeluaranPerKategori)

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        data: chartValues,
        backgroundColor: ['#198754', '#0d6efd', '#ffc107', '#dc3545', '#20c997', '#6f42c1'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  }

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center py-5">
        <Spinner animation="border" variant="success" />
        <p className="text-muted small mt-2">Memuat ringkasan toko...</p>
      </div>
    )
  }

  return (
    <Container className="pb-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0">Ringkasan Toko Pakan</h4>
          <small className="text-muted">Pantau omzet penjualan, pengeluaran kulakan, dan kondisi stok</small>
        </div>
        <Button as={Link} to="/transaksi" variant="success" size="sm">
          <i className="bi bi-plus-circle me-1"></i> Catat Transaksi
        </Button>
      </div>

      {/* 4 Kartu Ringkasan Utama */}
      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <Card className="card-modern h-100 border-start border-success border-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small fw-semibold">Total Pemasukan</span>
                <i className="bi bi-arrow-down-left-circle-fill text-success fs-4"></i>
              </div>
              <h5 className="fw-bold text-success mb-0">{formatRupiah(totalPemasukan)}</h5>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} lg={3}>
          <Card className="card-modern h-100 border-start border-danger border-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small fw-semibold">Total Pengeluaran</span>
                <i className="bi bi-arrow-up-right-circle-fill text-danger fs-4"></i>
              </div>
              <h5 className="fw-bold text-danger mb-0">{formatRupiah(totalPengeluaran)}</h5>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} lg={3}>
          <Card className="card-modern h-100 border-start border-primary border-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small fw-semibold">Saldo / Laba Bersih</span>
                <i className="bi bi-wallet2 text-primary fs-4"></i>
              </div>
              <h5 className={`fw-bold mb-0 ${labaBersih >= 0 ? 'text-primary' : 'text-danger'}`}>
                {formatRupiah(labaBersih)}
              </h5>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} lg={3}>
          <Card className="card-modern h-100 border-start border-warning border-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small fw-semibold">Pakan Stok Menipis</span>
                <i className="bi bi-exclamation-triangle-fill text-warning fs-4"></i>
              </div>
              <h5 className="fw-bold text-dark mb-0">{pakanStokTipis.length} Jenis Pakan</h5>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Grafik & Tabel Peringatan Stok */}
      <Row className="g-4">
        <Col lg={5}>
          <Card className="card-modern h-100 p-3">
            <Card.Body>
              <h6 className="fw-bold mb-3">Proporsi Pengeluaran per Kategori</h6>
              {chartValues.length === 0 ? (
                <div className="text-center text-muted py-5 small">
                  Belum ada data transaksi pengeluaran untuk ditampilkan pada grafik.
                </div>
              ) : (
                <div style={{ maxWidth: '280px', margin: '0 auto' }}>
                  <Doughnut
                    data={chartData}
                    options={{
                      plugins: {
                        legend: { position: 'bottom' },
                      },
                    }}
                  />
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={7}>
          <Card className="card-modern h-100 p-3">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">
                  <i className="bi bi-bell-fill text-warning me-2"></i>
                  Peringatan Stok Pakan Menipis / Habis
                </h6>
                <Button as={Link} to="/pakan" variant="outline-success" size="sm">
                  Kelola Stok
                </Button>
              </div>

              {pakanStokTipis.length === 0 ? (
                <div className="text-center text-success py-5 small">
                  <i className="bi bi-check-circle-fill fs-3 d-block mb-2"></i>
                  Semua stok pakan dalam kondisi aman!
                </div>
              ) : (
                <Table responsive hover size="sm" className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Nama Pakan</th>
                      <th>Hewan</th>
                      <th>Sisa Stok</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pakanStokTipis.map((item) => (
                      <tr key={item.id}>
                        <td className="fw-semibold">{item.nama_pakan}</td>
                        <td>{item.jenis_hewan}</td>
                        <td className="fw-bold">
                          {item.stok} {item.satuan}
                        </td>
                        <td>
                          {item.stok === 0 ? (
                            <Badge bg="danger">Habis</Badge>
                          ) : (
                            <Badge bg="warning" text="dark">Menipis</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  )
}
