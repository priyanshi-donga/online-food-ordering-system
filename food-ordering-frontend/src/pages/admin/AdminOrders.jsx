import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import { openWhatsAppOrderBill } from '../../utils/whatsappAndValidation';

const NEXT_PRIMARY_ACTION = {
  Pending: { target: 'Confirmed', label: 'Confirm Order', btnClass: 'btn-success', icon: 'bi-check2-circle' },
  Confirmed: { target: 'Preparing', label: 'Start Preparing', btnClass: 'btn-warning text-dark', icon: 'bi-fire' },
  Preparing: { target: 'Ready', label: 'Mark Ready (Auto-Assign)', btnClass: 'btn-primary', icon: 'bi-box-seam' },
  Ready: { target: 'Out_for_Delivery', label: 'Out for Delivery', btnClass: 'btn-info text-white', icon: 'bi-bicycle' },
  Out_for_Delivery: { target: 'Delivered', label: 'Mark Delivered', btnClass: 'btn-success', icon: 'bi-check-all' },
};

const ALL_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out_for_Delivery',
  'Delivered',
  'Cancelled',
];

export default function AdminOrders() {
  const [searchParams] = useSearchParams();
  const highlightedOrderId = searchParams.get('orderId');

  const [orders, setOrders] = useState([]);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // Filters & Pagination
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Selected order for full detail modal
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, size: 10 };
      if (statusFilter) params.order_status = statusFilter;
      if (paymentFilter) params.payment_status = paymentFilter;

      const [res, staffRes] = await Promise.all([
        adminService.getOrders(params),
        adminService.getUsers({ role: 'delivery_boy', size: 50 }).catch(() => ({ items: [] })),
      ]);

      setDeliveryBoys(staffRes?.items || []);

      if (res && res.items) {
        setOrders(res.items);
        setTotalPages(res.pages || 1);
        setTotalCount(res.total || 0);

        if (highlightedOrderId) {
          const match = res.items.find((o) => String(o.id) === String(highlightedOrderId));
          if (match) setSelectedOrder(match);
        }
      } else {
        setOrders([]);
      }
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to load admin orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter, paymentFilter]);

  const handleDirectStatusUpdate = async (order, targetStatus) => {
    if (!order || !targetStatus || order.status === targetStatus) return;
    try {
      setUpdatingOrderId(order.id);
      setError(null);
      const updated = await adminService.updateOrderStatus(order.id, targetStatus);
      const assignedBoyName = updated?.delivery?.delivery_boy_name || updated?.delivery?.delivery_boy?.name;
      setSuccessMsg(
        `Order #${order.id} updated to '${targetStatus.replace(/_/g, ' ')}'` +
          (targetStatus === 'Ready'
            ? assignedBoyName
              ? ` — Automatically assigned to Delivery Boy: ${assignedBoyName}!`
              : ' — Ready for delivery assignment!'
            : '!')
      );
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder(updated);
      }
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to update order status.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleManualAssignRider = async (orderId, deliveryBoyId) => {
    if (!deliveryBoyId) return;
    try {
      setUpdatingOrderId(orderId);
      setError(null);
      const updated = await adminService.manualAssignDelivery(orderId, deliveryBoyId);
      const riderName = updated?.delivery?.delivery_boy_name || 'Delivery Boy';
      setSuccessMsg(`Order #${orderId} assigned to ${riderName}!`);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(updated);
      }
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to assign delivery boy.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAutoAssignOrder = async (orderId) => {
    try {
      setUpdatingOrderId(orderId);
      setError(null);
      const updated = await adminService.retryOrderAssignment(orderId);
      const riderName =
        updated?.delivery?.delivery_boy_name || updated?.delivery?.delivery_boy?.name || 'Online Delivery Boy';
      setSuccessMsg(`Order #${orderId} automatically assigned to online rider: ${riderName}!`);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(updated);
      }
    } catch (err) {
      setError(
        err?.friendlyMessage ||
          err?.message ||
          'No online delivery boy found. Set a delivery boy to Online first!'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAdminReturnPayment = async (order) => {
    if (!order) return;
    try {
      setUpdatingOrderId(order.id);
      setError(null);
      const updated = await adminService.returnPayment(order.id);
      setSuccessMsg(
        `Payment Return of ₹${Number(order.total_amount).toFixed(2)} for Order #${order.id} completed (Refunded)!`
      );
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder(updated);
      }
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to process payment return.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="admin-orders-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Order Management
            </h1>
            <p className="text-muted small mb-0">
              Confirm orders, update kitchen preparation status, and assign delivery boys
            </p>
          </div>
          <button
            onClick={fetchOrders}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Refresh Orders
          </button>
        </div>

        {successMsg && (
          <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            {successMsg}
            <button type="button" className="btn-close" onClick={() => setSuccessMsg('')}></button>
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {/* Quick Status Filter Pills */}
        <div className="d-flex flex-wrap gap-2 mb-3">
          {[
            { value: '', label: 'All Orders' },
            { value: 'Pending', label: 'Pending (New)' },
            { value: 'Confirmed', label: 'Confirmed' },
            { value: 'Preparing', label: 'Preparing' },
            { value: 'Ready', label: 'Ready' },
            { value: 'Out_for_Delivery', label: 'Out for Delivery' },
            { value: 'Delivered', label: 'Delivered' },
            { value: 'Cancelled', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                statusFilter === tab.value
                  ? 'btn-primary text-white shadow-sm'
                  : 'btn-white bg-white border text-secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Table */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h5 className="fw-bold text-dark mb-0">Orders List ({totalCount})</h5>
            <div className="d-flex align-items-center gap-2">
              <select
                className="form-select form-select-sm rounded-3"
                style={{ width: '200px' }}
                value={paymentFilter}
                onChange={(e) => {
                  setPaymentFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Payment Statuses</option>
                <option value="Pending">Payment: Pending</option>
                <option value="Success">Payment: Paid (Success)</option>
                <option value="Failed">Payment: Failed</option>
                <option value="Refunded">Payment: Refunded</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-5">
              <Loading message="Fetching orders..." />
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-inbox fs-2"></i>
              <p className="mt-2 mb-0">No orders found matching the filter criteria.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>ID</th>
                    <th>Customer</th>
                    <th>Items & Total</th>
                    <th>Current Status</th>
                    <th>Payment</th>
                    <th>Delivery Boy</th>
                    <th className="text-end">Quick Actions (Confirm / Update)</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((ord) => {
                    const nextAction = NEXT_PRIMARY_ACTION[ord.status];
                    const isUpdating = updatingOrderId === ord.id;
                    const isHighlighted = String(ord.id) === String(highlightedOrderId);
                    const itemsList = ord.items || ord.order_items || [];
                    const delivStatus = ord.delivery?.status || ord.delivery?.delivery_status;
                    const riderName =
                      ord.delivery?.delivery_boy_name || ord.delivery?.delivery_boy?.name;

                    return (
                      <tr key={ord.id} className={isHighlighted ? 'table-warning' : ''}>
                        <td className="fw-bold text-dark">#{ord.id}</td>
                        <td>
                          <div className="fw-semibold text-dark">
                            {ord.user_name || ord.user?.name || `Customer #${ord.user_id}`}
                          </div>
                          <div className="text-muted small">
                            {ord.user_phone || ord.user?.phoneno || ord.user_email || ord.user?.email || ''}
                          </div>
                        </td>
                        <td>
                          <div className="fw-bold text-dark">₹{Number(ord.total_amount).toFixed(2)}</div>
                          <div className="text-muted small">{itemsList.length} item(s)</div>
                        </td>
                        <td>
                          <StatusBadge status={ord.status} type="order" />
                        </td>
                        <td>
                          <StatusBadge
                            status={ord.payment?.status || ord.payment_status}
                            type="payment"
                          />
                          <div className="text-muted small mt-1" style={{ fontSize: '0.72rem' }}>
                            {ord.payment?.payment_method || 'COD'}
                          </div>
                        </td>
                        <td>
                          {ord.delivery ? (
                            <div>
                              <StatusBadge status={delivStatus} type="delivery" />
                              <div className="text-dark small fw-medium mt-1">
                                <i className="bi bi-bicycle me-1 text-primary"></i>
                                {riderName || 'Assigned'}
                              </div>
                            </div>
                          ) : !['Delivered', 'Cancelled'].includes(ord.status) ? (
                            <div className="d-flex flex-column gap-1" style={{ width: '175px' }}>
                              <button
                                type="button"
                                onClick={() => handleAutoAssignOrder(ord.id)}
                                disabled={isUpdating}
                                className="btn btn-sm btn-outline-primary rounded-pill py-1 px-2 fw-semibold"
                                style={{ fontSize: '0.74rem' }}
                              >
                                <i className="bi bi-lightning-charge-fill me-1"></i>
                                Auto-Assign Online
                              </button>
                              <select
                                className="form-select form-select-sm rounded-3"
                                style={{ fontSize: '0.75rem' }}
                                defaultValue=""
                                disabled={isUpdating}
                                onChange={(e) => handleManualAssignRider(ord.id, e.target.value)}
                              >
                                <option value="" disabled>
                                  + Or Pick Rider
                                </option>
                                {deliveryBoys.map((boy) => (
                                  <option key={boy.id} value={boy.id}>
                                    {boy.name} {boy.is_available ? '(Online)' : '(Offline)'}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <span className="text-muted small">—</span>
                          )}
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex align-items-center justify-content-end gap-2 flex-wrap">
                            {/* 1-Click Primary Next Step Button */}
                            {nextAction && (
                              <button
                                type="button"
                                onClick={() => handleDirectStatusUpdate(ord, nextAction.target)}
                                disabled={isUpdating}
                                className={`btn btn-sm ${nextAction.btnClass} rounded-pill px-3 fw-semibold shadow-sm`}
                              >
                                {isUpdating ? (
                                  <span className="spinner-border spinner-border-sm me-1" />
                                ) : (
                                  <i className={`bi ${nextAction.icon} me-1`}></i>
                                )}
                                {nextAction.label}
                              </button>
                            )}

                            {/* 1-Click Cancel Button for any active order */}
                            {!['Delivered', 'Cancelled'].includes(ord.status) && (
                              <button
                                type="button"
                                onClick={() => handleDirectStatusUpdate(ord, 'Cancelled')}
                                disabled={isUpdating}
                                className="btn btn-sm btn-outline-danger rounded-pill px-3"
                                title="Cancel Order"
                              >
                                <i className="bi bi-x-circle me-1"></i> Cancel Order
                              </button>
                            )}

                            {/* 1-Click Payment Return Button after Order is Cancelled */}
                            {ord.status === 'Cancelled' &&
                              (ord.payment?.status || ord.payment_status) !== 'Refunded' && (
                                <button
                                  type="button"
                                  onClick={() => handleAdminReturnPayment(ord)}
                                  disabled={isUpdating}
                                  className="btn btn-sm btn-success rounded-pill px-3 fw-semibold shadow-sm"
                                  title="Return Payment to Customer"
                                >
                                  <i className="bi bi-cash-coin me-1"></i>
                                  {isUpdating
                                    ? 'Returning...'
                                    : `Payment Return (₹${Number(ord.total_amount).toFixed(2)})`}
                                </button>
                              )}

                            {ord.status === 'Cancelled' &&
                              (ord.payment?.status || ord.payment_status) === 'Refunded' && (
                                <span className="badge bg-success bg-opacity-10 text-success border border-success rounded-pill px-3 py-2">
                                  <i className="bi bi-check-circle-fill me-1"></i> Payment Returned
                                </span>
                              )}

                            {/* Direct Status Dropdown to set any status */}
                            {!['Delivered', 'Cancelled'].includes(ord.status) && (
                              <select
                                className="form-select form-select-sm rounded-pill border-secondary"
                                style={{ width: '135px', fontSize: '0.78rem' }}
                                value={ord.status}
                                disabled={isUpdating}
                                onChange={(e) => handleDirectStatusUpdate(ord, e.target.value)}
                                title="Change Order Status"
                              >
                                {ALL_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st.replace(/_/g, ' ')}
                                  </option>
                                ))}
                              </select>
                            )}

                            {/* Send WhatsApp Bill to Customer */}
                            <button
                              type="button"
                              onClick={() => openWhatsAppOrderBill(ord, ord.user_phone || ord.user?.phoneno)}
                              className="btn btn-sm btn-outline-success rounded-pill px-2"
                              title="Send Bill & Confirmation on Customer WhatsApp"
                            >
                              <i className="bi bi-whatsapp"></i>
                            </button>

                            {/* View Details Button */}
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="btn btn-sm btn-light border rounded-pill px-2"
                              title="View Full Order Details"
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="card-footer bg-white border-top py-3 d-flex justify-content-center">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage((p) => Math.max(1, p - 1))}>
                    Previous
                  </button>
                </li>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <li key={n} className={`page-item ${page === n ? 'active' : ''}`}>
                    <button className="page-link" onClick={() => setPage(n)}>
                      {n}
                    </button>
                  </li>
                ))}
                <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
                  <button
                    className="page-link"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Order Details Modal */}
        {selectedOrder && (
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content rounded-4 border-0 shadow">
                <div className="modal-header border-bottom py-3 px-4">
                  <div className="d-flex align-items-center gap-3">
                    <h5 className="modal-title fw-bold text-dark mb-0">
                      Order #{selectedOrder.id} Details
                    </h5>
                    <StatusBadge status={selectedOrder.status} type="order" />
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setSelectedOrder(null)}
                  ></button>
                </div>

                <div className="modal-body p-4">
                  {/* Cancelled Order Payment Return Bar inside Modal */}
                  {selectedOrder.status === 'Cancelled' && (
                    <div className="p-3 bg-light border rounded-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                      <div>
                        <div className="fw-bold text-danger">
                          <i className="bi bi-x-octagon-fill me-1"></i> Order Cancelled
                        </div>
                        <div className="small text-muted">
                          {(selectedOrder.payment?.status || selectedOrder.payment_status) === 'Refunded'
                            ? `Payment of ₹${Number(selectedOrder.total_amount).toFixed(2)} has been returned to the customer.`
                            : `Click "Payment Return" to refund ₹${Number(selectedOrder.total_amount).toFixed(2)} to the customer.`}
                        </div>
                      </div>
                      {(selectedOrder.payment?.status || selectedOrder.payment_status) !== 'Refunded' ? (
                        <button
                          type="button"
                          onClick={() => handleAdminReturnPayment(selectedOrder)}
                          disabled={updatingOrderId === selectedOrder.id}
                          className="btn btn-success btn-sm rounded-pill px-4 py-2 fw-bold shadow-sm"
                        >
                          <i className="bi bi-cash-coin me-1"></i>
                          {updatingOrderId === selectedOrder.id
                            ? 'Processing Return...'
                            : `Return Payment (₹${Number(selectedOrder.total_amount).toFixed(2)})`}
                        </button>
                      ) : (
                        <span className="badge bg-success rounded-pill px-3 py-2">
                          <i className="bi bi-check-circle-fill me-1"></i> Payment Returned (Refunded)
                        </span>
                      )}
                    </div>
                  )}

                  {/* Status Pipeline Control Bar inside Modal */}
                  {!['Delivered', 'Cancelled'].includes(selectedOrder.status) && (
                    <div className="p-3 bg-light border rounded-3 mb-4">
                      <div className="small fw-bold text-dark mb-2">
                        Update Order Status (1-Click):
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        {['Confirmed', 'Preparing', 'Ready', 'Out_for_Delivery', 'Delivered', 'Cancelled'].map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={
                                updatingOrderId === selectedOrder.id ||
                                selectedOrder.status === st
                              }
                              onClick={() => handleDirectStatusUpdate(selectedOrder, st)}
                              className={`btn btn-sm rounded-pill px-3 ${
                                selectedOrder.status === st
                                  ? 'btn-dark disabled'
                                  : st === 'Cancelled'
                                  ? 'btn-outline-danger'
                                  : 'btn-outline-primary'
                              }`}
                            >
                              {st.replace(/_/g, ' ')}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      <div className="p-3 bg-light rounded-3 h-100">
                        <div className="text-muted small mb-1">Customer Info</div>
                        <div className="fw-bold text-dark">
                          {selectedOrder.user_name || selectedOrder.user?.name || `Customer #${selectedOrder.user_id}`}
                        </div>
                        <div className="small text-secondary">
                          {selectedOrder.user_email || selectedOrder.user?.email}
                        </div>
                        <div className="small text-secondary">
                          {selectedOrder.user_phone || selectedOrder.user?.phoneno}
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="p-3 bg-light rounded-3 h-100">
                        <div className="text-muted small mb-1">Surat Delivery Address</div>
                        <div className="fw-semibold text-dark">
                          {selectedOrder.address?.address ||
                            selectedOrder.delivery_address_snapshot?.address ||
                            'Surat'}
                        </div>
                        <div className="small text-secondary">
                          {selectedOrder.address?.city || 'Surat'},{' '}
                          {selectedOrder.address?.state || 'Gujarat'} -{' '}
                          {selectedOrder.address?.pincode || ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Items */}
                  <h6 className="fw-bold text-dark mb-2">Ordered Dishes</h6>
                  <div className="table-responsive mb-4">
                    <table className="table table-sm table-bordered align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Dish</th>
                          <th className="text-center">Qty</th>
                          <th className="text-end">Price</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedOrder.items || selectedOrder.order_items || []).map((itm) => (
                          <tr key={itm.id}>
                            <td className="fw-medium">{itm.food_name || `Dish #${itm.food_id}`}</td>
                            <td className="text-center">{itm.quantity}</td>
                            <td className="text-end text-muted">₹{Number(itm.price).toFixed(2)}</td>
                            <td className="text-end fw-semibold">
                              ₹{Number(itm.price * itm.quantity).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan="3" className="text-end fw-bold">
                            Grand Total:
                          </td>
                          <td className="text-end fw-bold text-primary">
                            ₹{Number(selectedOrder.total_amount).toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Delivery Partner Assignment */}
                  <div className="p-3 border rounded-3 bg-light d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                      <h6 className="fw-bold text-dark mb-1">Delivery Partner Assignment</h6>
                      {selectedOrder.delivery ? (
                        <div>
                          <span className="fw-semibold text-dark">
                            {selectedOrder.delivery.delivery_boy_name ||
                              selectedOrder.delivery.delivery_boy?.name ||
                              'Assigned Partner'}
                          </span>
                          <span className="text-muted small ms-2">
                            ({selectedOrder.delivery.delivery_boy_phone ||
                              selectedOrder.delivery.delivery_boy?.phoneno ||
                              'No phone'})
                          </span>
                          <div className="mt-1">
                            <StatusBadge
                              status={
                                selectedOrder.delivery.status ||
                                selectedOrder.delivery.delivery_status
                              }
                              type="delivery"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="text-muted small">
                          Not assigned yet. Mark order as <strong>Ready</strong> for auto-assign or select a rider:
                        </div>
                      )}
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <select
                        className="form-select form-select-sm rounded-3"
                        defaultValue={selectedOrder.delivery?.delivery_boy_id || ''}
                        onChange={(e) => handleManualAssignRider(selectedOrder.id, e.target.value)}
                      >
                        <option value="" disabled>
                          Assign / Change Rider...
                        </option>
                        {deliveryBoys.map((boy) => (
                          <option key={boy.id} value={boy.id}>
                            {boy.name} ({boy.is_available ? 'Online' : 'Offline'})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4"
                    onClick={() => setSelectedOrder(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
