import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { deliveryService } from '../../services/deliveryService';
import DeliveryNav from '../../components/DeliveryNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function DeliveryProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await deliveryService.getProfile();
      setProfile(data);
    } catch (err) {
      setError(err?.message || 'Failed to load delivery profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleToggleAvailability = async () => {
    if (!profile) return;
    try {
      setToggling(true);
      setError(null);
      const updated = await deliveryService.toggleAvailability(!profile.is_available);
      setProfile(updated);
      setSuccessMsg(`Status updated to ${updated.is_available ? 'Online (Available)' : 'Offline'}.`);
    } catch (err) {
      setError(err?.message || 'Failed to update duty availability.');
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="delivery-profile-page bg-light min-vh-100 pb-5">
      <DeliveryNav
        isAvailable={profile?.is_available}
        onToggleAvailability={handleToggleAvailability}
        toggling={toggling}
      />

      <div className="container" style={{ maxWidth: '850px' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Rider Profile & Status
            </h1>
            <p className="text-muted small mb-0">Your delivery partner account and service territory credentials</p>
          </div>
          <Link to="/delivery" className="btn btn-outline-primary btn-sm rounded-pill px-3">
            <i className="bi bi-bicycle me-1"></i> Active Deliveries
          </Link>
        </div>

        {successMsg && (
          <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            {successMsg}
            <button type="button" className="btn-close" onClick={() => setSuccessMsg('')}></button>
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {loading ? (
          <Loading message="Loading profile..." />
        ) : !profile ? (
          <div className="card text-center p-5 border-0 shadow-sm rounded-4">
            <h4>Profile Unavailable</h4>
          </div>
        ) : (
          <div className="card border-0 shadow-sm rounded-4 bg-white p-4 p-md-5">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-4 border-bottom">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white"
                  style={{ width: '60px', height: '60px', background: 'linear-gradient(135deg, #0dcaf0 0%, #0aa2c0 100%)' }}
                >
                  <i className="bi bi-person fs-2"></i>
                </div>
                <div>
                  <h4 className="fw-bold text-dark mb-0">{profile.name}</h4>
                  <div className="text-muted small">{profile.email}</div>
                </div>
              </div>

              <div>
                <span className="badge bg-info text-white rounded-pill px-3 py-2 text-capitalize">
                  <i className="bi bi-bicycle me-1"></i> Delivery Partner
                </span>
              </div>
            </div>

            {/* Duty Availability Toggle Card */}
            <div className="p-3 bg-light rounded-3 my-4 d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div>
                <strong className="d-block text-dark">Shift & Duty Status</strong>
                <span className="small text-muted">
                  {profile.is_available
                    ? 'You are active and receiving auto-assigned orders in Surat.'
                    : 'You are offline and will not receive any new deliveries.'}
                </span>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className={`fw-bold small ${profile.is_available ? 'text-success' : 'text-danger'}`}>
                  {profile.is_available ? 'ONLINE' : 'OFFLINE'}
                </span>
                <div className="form-check form-switch m-0">
                  <input
                    className="form-check-input cursor-pointer"
                    type="checkbox"
                    role="switch"
                    id="profileSwitch"
                    checked={profile.is_available}
                    onChange={handleToggleAvailability}
                    disabled={toggling}
                    style={{ transform: 'scale(1.2)' }}
                  />
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold text-secondary">Contact Phone</label>
                <div className="p-2 bg-light rounded-3 text-dark fw-medium">
                  {profile.phoneno || 'Not provided'}
                </div>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold text-secondary">Service Territory</label>
                <div className="p-2 bg-light rounded-3 text-dark fw-medium">
                  Surat, Gujarat (PIN: 395xxx)
                </div>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold text-secondary">Email Verification</label>
                <div>
                  {profile.is_verified ? (
                    <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-2">
                      <i className="bi bi-patch-check-fill me-1"></i> Verified
                    </span>
                  ) : (
                    <span className="badge bg-warning bg-opacity-10 text-warning rounded-pill px-3 py-2">
                      Pending Verification
                    </span>
                  )}
                </div>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold text-secondary">Account Status</label>
                <div>
                  <span
                    className={`badge rounded-pill px-3 py-2 ${
                      profile.is_active ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
                    }`}
                  >
                    {profile.is_active ? 'Active & Approved' : 'Suspended'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
