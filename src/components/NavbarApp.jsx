import { Navbar, Nav, Container, Button } from 'react-bootstrap'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function NavbarApp() {
  const location = useLocation()

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <Navbar bg="success" variant="dark" expand="lg" className="shadow-sm mb-4 py-2">
      <Container>
        <Navbar.Brand as={Link} to="/" className="fw-bold d-flex align-items-center">
          <i className="bi bi-shop me-2 fs-5"></i>
          Toko Pakan Hewan
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="navbar-nav" />
        <Navbar.Collapse id="navbar-nav">
          <Nav className="me-auto ms-lg-3">
            <Nav.Link as={Link} to="/" active={location.pathname === '/'}>
              <i className="bi bi-speedometer2 me-1"></i> Dasbor
            </Nav.Link>
            <Nav.Link as={Link} to="/pakan" active={location.pathname === '/pakan'}>
              <i className="bi bi-box-seam me-1"></i> Stok Pakan
            </Nav.Link>
            <Nav.Link as={Link} to="/kategori" active={location.pathname === '/kategori'}>
              <i className="bi bi-tags me-1"></i> Kategori
            </Nav.Link>
            <Nav.Link as={Link} to="/transaksi" active={location.pathname === '/transaksi'}>
              <i className="bi bi-cash-coin me-1"></i> Transaksi
            </Nav.Link>
          </Nav>
          <Button variant="outline-light" size="sm" onClick={handleLogout} className="mt-2 mt-lg-0">
            <i className="bi bi-box-arrow-right me-1"></i> Keluar
          </Button>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  )
}