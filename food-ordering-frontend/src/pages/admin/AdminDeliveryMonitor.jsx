import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function AdminDeliveryMonitor() {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [deliveryStaff, setDeliveryStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchMonitorData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [pendingRes, staffRes] = await Promise.all([
        adminService.getPendingAssignments(),
        adminService.getUsers({ role: 'delivery_boy', size: 50 }),
      ]);

      setPendingOrders(Array.isArray(pendingRes) ? pendingRes : []);
      setDeliveryStaff(staffRes?.items || (Array.isArray(staffRes) ? staffRes : []));
    } catch (err) {
      setError(err?.message || 'Failed to load delivery monitor data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitorData();
  }, []);

  const handleRetryAll = async () => {
    try {
      setActionLoading(true);
      setError(null);
      const res = await adminService.retryAllAssignments();
      setSuccessMsg(res.message || 'Auto-assignment retry completed for all ready orders.');
      fetchMonitorData();
    } catch (err) {
      setError(err?.message || 'Failed to retry automatic assignments.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetryOrder = async (orderId) => {
    try {
      setActionLoading(true);
      setError(null);
      const res = await adminService.retryOrderAssignment(orderId);
      setSuccessMsg(res.message || `Automatic assignment re-evaluated for Order #${orderId}.`);
      fetchMonitorData();
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || `Failed to reassign Order #${orderId}.`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleRiderOnline = async (staff) => {
    try {
      setActionLoading(true);
      setError(null);
      const newStatus = !staff.is_available;
      await adminService.updateUserAvailability(staff.id, newStatus);
      setSuccessMsg(
        `${staff.name} is now ${newStatus ? 'ONLINE (Available) — any waiting orders have been auto-assigned!' : 'OFFLINE'}.`
      );
      fetchMonitorData();
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to update rider availability.');
    } finally {
      setActionLoading(false);
    }
  };

  const onlineStaff = deliveryStaff.filter((d) => d.is_active && d.is_available);
  const offlineStaff = deliveryStaff.filter((d) => !d.is_available || !d.is_active);

  return (
    <div className="admin-delivery-monitor-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Automatic Delivery Monitor
            </h1>
            <p className="text-muted small mb-0">
              Backend automatically assigns available delivery boys to orders once kitchen marks them "Ready"
            </p>
          </div>
          <div className="d-flex gap-2">
            <button
              onClick={fetchMonitorData}
              className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
              disabled={loading || actionLoading}
            >
              <i className="bi bi-arrow-clockwise me-1"></i> Refresh Monitor
            </button>
            {pendingOrders.length > 0 && (
              <button
                onClick={handleRetryAll}
                className="btn btn-danger btn-sm rounded-pill px-3 shadow-sm"
                disabled={actionLoading}
              >
                <i className="bi bi-arrow-repeat me-1"></i>
                {actionLoading ? 'Assigning...' : 'Retry All Pending'}
              </button>
            )}
          </div>
        </div>

        {successMsg && (
          <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            {successMsg}
            <button type="button" className="btn-close" onClick={() => setSuccessMsg('')}></button>
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {/* Informational Banner */}
        <div className="alert alert-info border-0 rounded-4 shadow-sm p-4 mb-4 bg-white border-start border-4 border-info">
          <div className="d-flex align-items-start gap-3">
            <span className="badge bg-info text-white p-2 rounded-circle fs-5">
              <i className="bi bi-cpu"></i>
            </span>
            <div>
              <h6 className="fw-bold text-dark mb-1">How Automatic Assignment Works:</h6>
              <p className="small text-secondary mb-0">
                You do not need to manually pick a delivery boy. As soon as any order transitions to <strong>Ready</strong>, the FastAPI backend queries available, active delivery boys stationed in Surat and automatically assigns the order. If no delivery partners are currently online, orders wait safely in the unassigned queue below and can be retried as soon as a rider logs in.
              </p>
            </div>
          </div>
        </div>

        {/* Fleet Availability Cards */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="small text-muted fw-semibold">Online Riders (Available)</div>
                  <div className="h3 fw-bold text-success mb-0">{onlineStaff.length}</div>
                </div>
                <div className="badge bg-success bg-opacity-10 text-success p-3 rounded-circle fs-4">
                  <i className="bi bi-check-circle-fill"></i>
                </div>
              </div>
              <div className="small text-muted mt-2">Ready to take new delivery assignments</div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="small text-muted fw-semibold">Offline / Busy Riders</div>
                  <div className="h3 fw-bold text-secondary mb-0">{offlineStaff.length}</div>
                </div>
                <div className="badge bg-light text-secondary p-3 rounded-circle fs-4">
                  <i className="bi bi-moon-stars-fill"></i>
                </div>
              </div>
              <div className="small text-muted mt-2">Currently off-duty or deactivated</div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="small text-muted fw-semibold">Unassigned Ready Orders</div>
                  <div className={`h3 fw-bold mb-0 ${pendingOrders.length > 0 ? 'text-danger' : 'text-success'}`}>
                    {pendingOrders.length}
                  </div>
                </div>
                <div
                  className={`badge p-3 rounded-circle fs-4 ${
                    pendingOrders.length > 0 ? 'bg-danger bg-opacity-10 text-danger' : 'bg-success bg-opacity-10 text-success'
                  }`}
                >
                  <i className={`bi ${pendingOrders.length > 0 ? 'bi-exclamation-triangle-fill' : 'bi-shield-check'}`}></i>
                </div>
              </div>
              <div className="small text-muted mt-2">
                {pendingOrders.length > 0 ? 'Waiting for available delivery staff' : 'All ready food is dispatched'}
              </div>
            </div>
          </div>
        </div>

        {/* Unassigned Ready Orders Queue */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden mb-4">
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold text-dark mb-0">
              <i className="bi bi-clock-history me-2 text-danger"></i>
              Unassigned Ready Orders Queue
            </h5>
            <span className="badge bg-light text-dark rounded-pill px-3 py-1">
              {pendingOrders.length} waiting
            </span>
          </div>

          {loading ? (
            <div className="p-5">
              <Loading message="Checking auto-dispatch queue..." />
            </div>
          ) : pendingOrders.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-check-circle text-success fs-1"></i>
              <h6 className="fw-bold text-dark mt-3 mb-1">Queue Clear!</h6>
              <p className="small text-muted mb-0">
                All food orders marked as "Ready" have been automatically assigned to delivery partners.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Delivery Address (Surat)</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th className="text-end">Auto-Assign Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingOrders.map((ord) => (
                    <tr key={ord.order_id}>
                      <td className="fw-bold text-dark">#{ord.order_id}</td>
                      <td>
                        <div className="fw-semibold text-dark">{ord.user_name}</div>
                        <div className="text-muted small">User ID #{ord.user_id}</div>
                      </td>
                      <td>
                        <div className="small text-dark" style={{ maxWidth: '250px' }}>
                          {ord.delivery_address}
                        </div>
                      </td>
                      <td className="fw-bold text-dark">₹{Number(ord.total_amount).toFixed(2)}</td>
                      <td>
                        <StatusBadge status={ord.status} type="order" />
                      </td>
                      <td>
                        <StatusBadge status={ord.payment_status} type="payment" />
                      </td>
                      <td className="text-end">
                        <button
                          onClick={() => handleRetryOrder(ord.order_id)}
                          className="btn btn-sm btn-outline-danger rounded-pill px-3"
                          disabled={actionLoading}
                        >
                          <i className="bi bi-arrow-clockwise me-1"></i>
                          Retry Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Fleet Staff Status Table */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div className="card-header bg-white border-bottom py-3 px-4">
            <h5 className="fw-bold text-dark mb-0">
              <i className="bi bi-bicycle me-2 text-primary"></i>
              Delivery Staff Status
            </h5>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light small text-muted">
                <tr>
                  <th>Delivery Boy</th>
                  <th>Contact</th>
                  <th>Account Status</th>
                  <th>Duty Availability</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {deliveryStaff.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-4 text-muted small">
                      No delivery personnel registered yet.
                    </td>
                  </tr>
                ) : (
                  deliveryStaff.map((staff) => (
                    <tr key={staff.id}>
                      <td>
                        <div className="fw-bold text-dark">{staff.name}</div>
                        <div className="text-muted small">{staff.email}</div>
                      </td>
                      <td>{staff.phoneno || 'No phone'}</td>
                      <td>
                        <span
                          className={`badge rounded-pill px-3 py-1 ${
                            staff.is_active ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
                          }`}
                        >
                          {staff.is_active ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className={`badge rounded-pill px-3 py-1 ${
                              staff.is_available ? 'bg-primary text-white' : 'bg-secondary'
                            }`}
                          >
                            {staff.is_available ? 'Online & Available' : 'Offline'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleRiderOnline(staff)}
                            disabled={actionLoading}
                            className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold ${
                              staff.is_available ? 'btn-outline-secondary' : 'btn-success'
                            }`}
                            style={{ fontSize: '0.75rem' }}
                          >
                            <i className={`bi ${staff.is_available ? 'bi-pause-circle' : 'bi-lightning-charge-fill'} me-1`}></i>
                            {staff.is_available ? 'Set Offline' : 'Set Online (Auto-Assign)'}
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">Delivery Boy</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
