import { useState, useEffect } from 'react';
import { deliveryService } from '../../services/deliveryService';
import DeliveryNav from '../../components/DeliveryNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function DeliveryEarnings() {
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEarningsData = async () => {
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
      setError(err?.message || 'Failed to load delivery earnings records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsData();
  }, []);

  const completedDeliveries = history.filter((h) => h.status === 'Delivered');
  const deliveryPayoutPerOrder = 40.0; // ₹40 rider incentive per completed drop
  const totalRiderEarnings = completedDeliveries.length * deliveryPayoutPerOrder;

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="delivery-earnings-page bg-light min-vh-100 pb-5">
      <DeliveryNav isAvailable={profile?.is_available} />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Earnings & Cash Settlements
            </h1>
            <p className="text-muted small mb-0">
              Track your delivery commissions, trips completed, and Cash on Delivery (COD) collection
            </p>
          </div>

          <button
            onClick={handlePrintReceipt}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
          >
            <i className="bi bi-printer me-1"></i> Print Shift Settlement
          </button>
        </div>

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {loading ? (
          <Loading message="Calculating earnings..." />
        ) : (
          <>
            {/* KPI Cards */}
            <div className="row g-3 mb-4">
              {/* Estimated Rider Payout */}
              <div className="col-12 col-md-4">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Rider Trip Earnings</span>
                  <h2 className="fw-bold text-success mb-1 mt-2">
                    ₹{totalRiderEarnings.toFixed(2)}
                  </h2>
                  <div className="small text-muted">
                    Based on ₹{deliveryPayoutPerOrder} per completed delivery drop
                  </div>
                </div>
              </div>

              {/* Completed Deliveries */}
              <div className="col-12 col-md-4">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Completed Orders</span>
                  <h2 className="fw-bold text-dark mb-1 mt-2">{completedDeliveries.length}</h2>
                  <div className="small text-muted">
                    Across Surat territory ({history.length} total assigned)
                  </div>
                </div>
              </div>

              {/* Settlement Status */}
              <div className="col-12 col-md-4">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Cash Remittance Notice</span>
                  <h4 className="fw-bold text-warning mb-1 mt-2">Daily Kitchen Settlement</h4>
                  <div className="small text-muted">
                    Hand over any collected COD physical cash to the restaurant cashier at end of shift.
                  </div>
                </div>
              </div>
            </div>

            {/* Shift History Table */}
            <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                <h5 className="fw-bold text-dark mb-0">Delivery Settlement Log</h5>
                <span className="badge bg-light text-dark rounded-pill px-3 py-1">
                  {completedDeliveries.length} Trips
                </span>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light small text-muted">
                    <tr>
                      <th>Delivery Ref</th>
                      <th>Order ID</th>
                      <th>Date & Time</th>
                      <th>Delivery Fee Payout</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {completedDeliveries.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4 text-muted small">
                          No completed trips recorded yet. Deliver assigned orders to accumulate earnings.
                        </td>
                      </tr>
                    ) : (
                      completedDeliveries.map((item) => (
                        <tr key={item.id}>
                          <td className="fw-bold text-dark">#{item.id}</td>
                          <td className="fw-semibold text-primary">Order #{item.order_id}</td>
                          <td className="text-muted small">
                            {item.delivered_at
                              ? new Date(item.delivered_at).toLocaleString()
                              : item.assigned_at
                              ? new Date(item.assigned_at).toLocaleString()
                              : '—'}
                          </td>
                          <td className="fw-bold text-success">+ ₹{deliveryPayoutPerOrder.toFixed(2)}</td>
                          <td>
                            <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-1">
                              Delivered & Eligible
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
