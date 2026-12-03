import { useState, useEffect } from 'react';
import { deliveryService } from '../../services/deliveryService';
import DeliveryNav from '../../components/DeliveryNav';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function DeliveryHistory() {
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [profData, histData] = await Promise.all([
        deliveryService.getProfile(),
        deliveryService.getHistory(),
      ]);

      setProfile(profData);
      setHistory(Array.isArray(histData) ? histData : []);
    } catch (err) {
      setError(err?.message || 'Failed to load delivery history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const completedCount = history.filter((h) => h.status === 'Delivered').length;

  return (
    <div className="delivery-history-page bg-light min-vh-100 pb-5">
      <DeliveryNav isAvailable={profile?.is_available} />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Delivery History
            </h1>
            <p className="text-muted small mb-0">Record of your past deliveries and fulfillment track record</p>
          </div>
          <button
            onClick={fetchData}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Refresh History
          </button>
        </div>

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {/* Metric Cards */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-6 col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <div className="text-muted small fw-semibold">Completed Deliveries</div>
              <div className="h2 fw-bold text-success mb-1">{completedCount}</div>
              <div className="small text-muted">Successfully delivered to customers</div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <div className="text-muted small fw-semibold">Total Assignments</div>
              <div className="h2 fw-bold text-dark mb-1">{history.length}</div>
              <div className="small text-muted">Lifetime orders received</div>
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <div className="text-muted small fw-semibold">Service Area</div>
              <div className="h2 fw-bold text-primary mb-1">Surat</div>
              <div className="small text-muted">Gujarat territory (395xxx)</div>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold text-dark mb-0">Past Delivery Records</h5>
            <span className="badge bg-light text-dark rounded-pill px-3 py-1">
              {history.length} Records
            </span>
          </div>

          {loading ? (
            <div className="p-5">
              <Loading message="Loading past delivery records..." />
            </div>
          ) : history.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-clock-history fs-2"></i>
              <p className="mt-2 mb-0">No past deliveries recorded yet.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>Delivery ID</th>
                    <th>Order ID</th>
                    <th>Status</th>
                    <th>Assigned At</th>
                    <th>Delivered At</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="fw-bold text-dark">#{item.id}</td>
                      <td className="fw-semibold text-primary">Order #{item.order_id}</td>
                      <td>
                        <StatusBadge status={item.status} type="delivery" />
                      </td>
                      <td className="text-muted small">
                        {item.assigned_at ? new Date(item.assigned_at).toLocaleString() : '—'}
                      </td>
                      <td className="text-success small fw-medium">
                        {item.delivered_at ? new Date(item.delivered_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
