import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg sticky-top bg-white border-bottom shadow-sm py-2">
      <div className="container">
        {/* Brand Logo */}
        <Link to="/" className="navbar-brand d-flex align-items-center gap-2 text-decoration-none">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center text-white shadow-sm"
            style={{
              width: '44px',
              height: '44px',
              background: 'linear-gradient(135deg, #d84315 0%, #f59e0b 100%)',
            }}
          >
            <i className="bi bi-egg-fried fs-4"></i>
          </div>
          <div>
            <span
              className="fw-bold fs-4 text-dark d-block lh-1"
              style={{ fontFamily: 'Playfair Display, serif' }}
            >
              Surat Rasoi
            </span>
            <span className="text-muted small text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '1px' }}>
              Royal Indian Kitchen • Surat
            </span>
          </div>
        </Link>

        {/* Mobile Toggler */}
        <button
          className="navbar-toggler border-0 shadow-none"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarContent"
          aria-controls="navbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Navigation Content */}
        <div className="collapse navbar-collapse" id="navbarContent">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-4 gap-lg-1">
            <li className="nav-item">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `nav-link customer-nav-link px-3 py-2 rounded-pill fw-semibold transition-all ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                Home
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink
                to="/menu"
                className={({ isActive }) =>
                  `nav-link customer-nav-link px-3 py-2 rounded-pill fw-semibold transition-all ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                Menu
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  `nav-link customer-nav-link px-3 py-2 rounded-pill fw-semibold transition-all ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                About Us
              </NavLink>
            </li>

            <li className="nav-item">
              <NavLink
                to="/contact"
                className={({ isActive }) =>
                  `nav-link customer-nav-link px-3 py-2 rounded-pill fw-semibold transition-all ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                Contact Us
              </NavLink>
            </li>

            {/* Customer Protected Navigation */}
            {isAuthenticated && role === 'user' && (
              <>
                <li className="nav-item">
                  <NavLink
                    to="/orders"
                    className={({ isActive }) =>
                      `nav-link customer-nav-link px-3 py-2 rounded-pill fw-semibold transition-all ${
                        isActive ? 'active' : ''
                      }`
                    }
                  >
                    My Orders
                  </NavLink>
                </li>
              </>
            )}

            {/* Admin Portal Quick Link */}
            {isAuthenticated && role === 'admin' && (
              <li className="nav-item">
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `nav-link px-3 fw-bold text-danger transition-all ${isActive ? 'active' : ''}`
                  }
                >
                  <i className="bi bi-shield-check me-1"></i> Admin Portal
                </NavLink>
              </li>
            )}

            {/* Delivery Partner Quick Link */}
            {isAuthenticated && role === 'delivery_boy' && (
              <li className="nav-item">
                <NavLink
                  to="/delivery"
                  className={({ isActive }) =>
                    `nav-link px-3 fw-bold text-info transition-all ${isActive ? 'active' : ''}`
                  }
                >
                  <i className="bi bi-bicycle me-1"></i> Delivery Portal
                </NavLink>
              </li>
            )}
          </ul>

          {/* Right Section: Live Cart & User Account */}
          <div className="d-flex align-items-center gap-3">
            {/* Live Cart Button (Customers and Guests) */}
            {(!role || role === 'user') && (
              <Link
                to="/cart"
                className="btn btn-light rounded-pill px-3 py-2 position-relative border shadow-sm d-flex align-items-center gap-2 hover-lift"
              >
                <i className="bi bi-bag-heart-fill text-primary fs-5"></i>
                <span className="fw-semibold text-dark d-none d-sm-inline">Cart</span>
                {cartCount > 0 && (
                  <span className="badge rounded-pill bg-danger border border-white animate-pulse-glow">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Dropdown or Sign In CTA */}
            {isAuthenticated ? (
              <div className="dropdown">
                <button
                  className="btn btn-outline-secondary dropdown-toggle rounded-pill px-3 py-2 d-flex align-items-center gap-2 border bg-light"
                  type="button"
                  id="userNavMenu"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className="bi bi-person-circle fs-5 text-primary"></i>
                  <span className="fw-semibold text-dark small text-truncate" style={{ maxWidth: '120px' }}>
                    {user?.name || 'My Account'}
                  </span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-4 p-2 mt-2" aria-labelledby="userNavMenu">
                  <li className="px-3 py-2 border-bottom mb-1">
                    <div className="fw-bold text-dark">{user?.name}</div>
                    <div className="small text-muted">{user?.email}</div>
                    <span className="badge bg-secondary rounded-pill px-2 py-1 mt-1 text-capitalize" style={{ fontSize: '0.72rem' }}>
                      {role === 'user' ? 'Customer' : role?.replace(/_/g, ' ')}
                    </span>
                  </li>

                  {role === 'user' && (
                    <>
                      <li>
                        <Link to="/orders" className="dropdown-item rounded-3 py-2 small">
                          <i className="bi bi-receipt me-2 text-primary"></i> My Orders
                        </Link>
                      </li>
                      <li>
                        <Link to="/reviews" className="dropdown-item rounded-3 py-2 small">
                          <i className="bi bi-star me-2 text-primary"></i> My Reviews
                        </Link>
                      </li>
                    </>
                  )}

                  {role === 'admin' && (
                    <li>
                      <Link to="/admin" className="dropdown-item rounded-3 py-2 small text-danger fw-semibold">
                        <i className="bi bi-speedometer2 me-2"></i> Admin Dashboard
                      </Link>
                    </li>
                  )}

                  {role === 'delivery_boy' && (
                    <li>
                      <Link to="/delivery" className="dropdown-item rounded-3 py-2 small text-info fw-semibold">
                        <i className="bi bi-bicycle me-2"></i> Delivery Dashboard
                      </Link>
                    </li>
                  )}

                  <li>
                    <Link to="/profile" className="dropdown-item rounded-3 py-2 small">
                      <i className="bi bi-person-gear me-2 text-secondary"></i> Account Settings
                    </Link>
                  </li>

                  <li><hr className="dropdown-divider" /></li>

                  <li>
                    <button onClick={handleLogout} className="dropdown-item rounded-3 py-2 small text-danger">
                      <i className="bi bi-box-arrow-right me-2"></i> Sign Out
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="d-flex align-items-center gap-2">
                <Link to="/login" className="btn btn-outline-primary btn-sm rounded-pill px-3 py-2">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm rounded-pill px-3 py-2 shadow-sm d-none d-sm-inline-block">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
