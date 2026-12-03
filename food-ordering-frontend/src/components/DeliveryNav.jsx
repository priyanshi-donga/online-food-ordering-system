import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DeliveryNav({ isAvailable, onToggleAvailability, toggling }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { to: '/delivery', label: 'Active Deliveries', icon: 'bi-bicycle', end: true },
    { to: '/delivery/navigator', label: 'Route Map', icon: 'bi-compass' },
    { to: '/delivery/earnings', label: 'Earnings & COD', icon: 'bi-cash-stack' },
    { to: '/delivery/history', label: 'Delivery History', icon: 'bi-clock-history' },
    { to: '/delivery/guidelines', label: 'Safety Rules', icon: 'bi-shield-check' },
    { to: '/delivery/profile', label: 'My Profile', icon: 'bi-person-circle' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Top Header */}
      <div className="admin-mobile-topbar d-lg-none bg-white border-bottom px-3 py-2 d-flex align-items-center justify-content-between sticky-top shadow-sm">
        <div className="d-flex align-items-center gap-2">
          <div
            className="rounded-3 d-flex align-items-center justify-content-center text-white fw-bold"
            style={{ width: '34px', height: '34px', backgroundColor: '#0284c7' }}
          >
            <i className="bi bi-bicycle"></i>
          </div>
          <span className="fw-bold text-dark">Delivery Panel</span>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <i className={`bi ${mobileOpen ? 'bi-x-lg' : 'bi-list'} fs-5`}></i>
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="admin-sidebar-backdrop d-lg-none"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`admin-sidebar bg-white border-end d-flex flex-column ${mobileOpen ? 'open' : ''}`}>
        {/* Brand Header */}
        <div className="p-3 border-bottom d-flex align-items-center gap-2">
          <div
            className="rounded-3 d-flex align-items-center justify-content-center text-white shadow-sm flex-shrink-0"
            style={{ width: '40px', height: '40px', backgroundColor: '#0284c7' }}
          >
            <i className="bi bi-bicycle fs-5"></i>
          </div>
          <div className="overflow-hidden">
            <div className="fw-bold text-dark text-truncate" style={{ fontSize: '1.05rem' }}>
              Surat Rasoi
            </div>
            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
              Delivery Partner Panel
            </div>
          </div>
        </div>

        {/* Duty Status Switch inside Sidebar */}
        {onToggleAvailability && (
          <div className="px-3 pt-3 pb-1">
            <div className="d-flex align-items-center justify-content-between bg-light px-3 py-2 rounded-3 border">
              <span className={`small fw-bold ${isAvailable ? 'text-success' : 'text-danger'}`}>
                {isAvailable ? '● Online' : '○ Offline'}
              </span>
              <div className="form-check form-switch m-0">
                <input
                  className="form-check-input cursor-pointer"
                  type="checkbox"
                  role="switch"
                  id="navAvailabilitySwitch"
                  checked={Boolean(isAvailable)}
                  onChange={onToggleAvailability}
                  disabled={toggling}
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <div className="p-2 flex-grow-1 overflow-auto">
          <div className="text-uppercase text-muted fw-bold px-3 py-2" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
            Rider Menu
          </div>
          <nav className="nav flex-column gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `admin-sidebar-link nav-link d-flex align-items-center gap-3 px-3 py-2 rounded-3 fw-medium text-decoration-none ${
                    isActive ? 'active' : 'text-secondary'
                  }`
                }
              >
                <i className={`bi ${link.icon} fs-6`}></i>
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom User & Logout */}
        <div className="p-3 border-top bg-light">
          <div className="d-flex align-items-center gap-2 mb-3">
            <div
              className="rounded-circle bg-white border d-flex align-items-center justify-content-center text-info fw-bold flex-shrink-0"
              style={{ width: '36px', height: '36px' }}
            >
              {user?.name ? user.name.charAt(0).toUpperCase() : 'D'}
            </div>
            <div className="overflow-hidden">
              <div className="fw-semibold text-dark small text-truncate">
                {user?.name || 'Delivery Partner'}
              </div>
              <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                {user?.email || 'rider@food.com'}
              </div>
            </div>
          </div>

          <div className="d-grid gap-2">
            <Link
              to="/"
              className="btn btn-sm btn-outline-secondary rounded-3 d-flex align-items-center justify-content-center gap-2 bg-white"
            >
              <i className="bi bi-shop"></i> View Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-sm btn-outline-danger rounded-3 d-flex align-items-center justify-content-center gap-2"
            >
              <i className="bi bi-box-arrow-right"></i> Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
