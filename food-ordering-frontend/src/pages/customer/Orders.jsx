import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { useCart } from '../../context/CartContext';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';
import { openWhatsAppOrderBill } from '../../utils/whatsappAndValidation';

export default function Orders() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [cancellingId, setCancellingId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [returningId, setReturningId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');

  const handleReturnPayment = async (order) => {
    try {
      setReturningId(order.id);
      setError(null);
      setActionSuccess('');
      await orderService.returnPayment(order.id);
      setActionSuccess(
        `Payment Return of ₹${Number(order.total_amount).toFixed(2)} for Order #${order.id} has been processed (Refunded) successfully!`
      );
      fetchOrders();
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Could not process payment return.');
    } finally {
      setReturningId(null);
    }
  };

  const handleReorder = async (order) => {
    if (!order?.order_items?.length) return;
    try {
      setReorderingId(order.id);
      for (const item of order.order_items) {
        if (item.food_id) {
          await addToCart(item.food_id, item.quantity || 1);
        }
      }
      navigate('/cart');
    } catch {
      setError('Could not add all items from this order to your cart.');
    } finally {
      setReorderingId(null);
    }
  };

  const limit = 5;

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, limit };
      if (statusFilter) params.status = statusFilter;
      
      const res = await orderService.getMyOrders(params);
      // Backend returns pagination format: { total, page, limit, pages, items }
      if (res && res.items) {
        setOrders(res.items);
        setTotalPages(res.pages || 1);
      } else if (Array.isArray(res)) {
        setOrders(res);
        setTotalPages(1);
      } else {
        setOrders([]);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const handleCancelClick = (id) => {
    setCancellingId(id);
  };

  const confirmCancel = async () => {
    if (!cancellingId) return;
    try {
      setActionLoading(true);
      setActionSuccess('');
      await orderService.cancelOrder(cancellingId);
      setActionSuccess(`Order #${cancellingId} was cancelled successfully.`);
      setCancellingId(null);
      fetchOrders();
    } catch (err) {
      setError(err?.message || 'Could not cancel order. It may already be preparing or out for delivery.');
      setCancellingId(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="orders-page py-5">
      <div className="container" style={{ maxWidth: '960px' }}>
        {/* Header */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              My Orders
            </h1>
            <p className="text-muted small mb-0">Track and view your recent culinary orders</p>
          </div>
          <Link to="/menu" className="btn btn-outline-primary btn-sm rounded-pill px-3">
            <i className="bi bi-plus-circle me-1"></i> Order More Food
          </Link>
        </div>

        {/* Filter Pills */}
        <div className="filter-bar bg-white p-2 rounded-3 shadow-sm mb-4 border d-flex flex-wrap gap-2 align-items-center">
          <span className="text-muted small fw-semibold ms-2 me-1">Filter by:</span>
          {['', 'Pending', 'Confirmed', 'Preparing', 'Ready', 'Out_for_Delivery', 'Delivered', 'Cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`btn btn-sm rounded-pill px-3 py-1 ${
                statusFilter === st ? 'btn-primary text-white shadow-sm' : 'btn-light text-secondary'
              }`}
              style={{ fontSize: '0.82rem' }}
            >
              {st === '' ? 'All Orders' : st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        {actionSuccess && (
          <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            {actionSuccess}
            <button type="button" className="btn-close" onClick={() => setActionSuccess('')}></button>
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {/* Loading */}
        {loading ? (
          <Loading message="Fetching your orders..." />
        ) : orders.length === 0 ? (
          <div className="card text-center p-5 border-0 shadow-sm rounded-4 bg-white">
            <div className="mb-3">
              <span className="badge bg-light p-3 rounded-circle text-primary" style={{ fontSize: '2.5rem' }}>
                <i className="bi bi-receipt"></i>
              </span>
            </div>
            <h4 className="fw-bold mb-2">No orders found</h4>
            <p className="text-muted mb-4">
              {statusFilter
                ? `You have no orders matching the "${statusFilter.replace(/_/g, ' ')}" status.`
                : 'You have not placed any delicious orders yet. Explore our royal menu!'}
            </p>
            <div className="d-flex justify-content-center gap-2">
              {statusFilter ? (
                <button onClick={() => setStatusFilter('')} className="btn btn-outline-secondary rounded-pill px-4">
                  Clear Filter
                </button>
              ) : (
                <Link to="/menu" className="btn btn-primary rounded-pill px-4">
                  Browse Royal Menu
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="order-list d-flex flex-column gap-3">
            {orders.map((order) => {
              const canCancel = !['Delivered', 'Cancelled'].includes(order.status);
              const isDelivered = order.status === 'Delivered';
              const isCancelled = order.status === 'Cancelled';
              const payStatus =
                order.payment?.status || order.payment?.payment_status || order.payment_status;
              const isRefunded = payStatus === 'Refunded';
              const createdDate = order.created_at ? new Date(order.created_at).toLocaleString() : 'N/A';

              return (
                <div key={order.id} className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                  <div className="card-header bg-light border-0 py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="d-flex align-items-center gap-3">
                      <span className="badge bg-dark rounded-pill px-3 py-2 fw-medium">Order #{order.id}</span>
                      <span className="text-muted small">
                        <i className="bi bi-calendar3 me-1"></i> {createdDate}
                      </span>
                    </div>
                    <div className="d-flex gap-2 align-items-center">
                      <StatusBadge status={order.status} type="order" />
                      {order.payment && <StatusBadge status={order.payment.payment_status} type="payment" />}
                    </div>
                  </div>

                  <div className="card-body p-4">
                    {/* Items brief */}
                    <div className="mb-3">
                      <h6 className="fw-bold text-dark mb-2" style={{ fontSize: '0.9rem' }}>
                        Dishes Ordered:
                      </h6>
                      <ul className="list-unstyled mb-0 d-flex flex-column gap-1">
                        {order.order_items && order.order_items.map((item, idx) => (
                          <li key={idx} className="small text-secondary d-flex justify-content-between">
                            <span>
                              <strong>{item.quantity}x</strong> {item.food_name || `Food #${item.food_id}`}
                            </span>
                            <span className="text-dark fw-medium">₹{Number(item.price * item.quantity).toFixed(2)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <hr className="my-3 opacity-25" />

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                      <div>
                        <div className="small text-muted">Delivery Address:</div>
                        <div className="small fw-medium text-dark">
                          {order.delivery_address_snapshot
                            ? `${order.delivery_address_snapshot.area}, ${order.delivery_address_snapshot.city}`
                            : 'Surat, Gujarat'}
                        </div>
                      </div>

                      <div className="text-end">
                        <div className="small text-muted">Total Paid / Amount:</div>
                        <div className="h5 fw-bold text-primary mb-0">
                          ₹{Number(order.total_amount || 0).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="card-footer bg-white border-top py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                      {order.delivery && (
                        <span className="small text-muted">
                          <i className="bi bi-bicycle me-1 text-primary"></i>
                          Delivery: <strong className="text-dark">{order.delivery.delivery_status?.replace(/_/g, ' ')}</strong>
                        </span>
                      )}
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openWhatsAppOrderBill(order)}
                        className="btn btn-outline-success btn-sm rounded-pill px-3 fw-semibold"
                      >
                        <i className="bi bi-whatsapp me-1"></i> WhatsApp Bill
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReorder(order)}
                        disabled={reorderingId === order.id}
                        className="btn btn-outline-primary btn-sm rounded-pill px-3"
                      >
                        <i className="bi bi-arrow-repeat me-1"></i>
                        {reorderingId === order.id ? 'Adding...' : 'Reorder'}
                      </button>
                      {canCancel && (
                        <button
                          onClick={() => handleCancelClick(order.id)}
                          className="btn btn-outline-danger btn-sm rounded-pill px-3"
                          disabled={actionLoading}
                        >
                          <i className="bi bi-x-circle me-1"></i> Cancel Order
                        </button>
                      )}

                      {isCancelled && !isRefunded && (
                        <button
                          type="button"
                          onClick={() => handleReturnPayment(order)}
                          disabled={returningId === order.id}
                          className="btn btn-success btn-sm rounded-pill px-3 fw-semibold shadow-sm"
                        >
                          <i className="bi bi-cash-coin me-1"></i>
                          {returningId === order.id
                            ? 'Processing Return...'
                            : `Payment Return (₹${Number(order.total_amount).toFixed(2)})`}
                        </button>
                      )}

                      {isCancelled && isRefunded && (
                        <span className="badge bg-success bg-opacity-10 text-success border border-success rounded-pill px-3 py-2 d-inline-flex align-items-center">
                          <i className="bi bi-check-circle-fill me-1"></i>
                          Payment Returned (₹{Number(order.total_amount).toFixed(2)})
                        </span>
                      )}

                      {!isCancelled && (
                        <Link
                          to={`/reviews?orderId=${order.id}`}
                          className="btn btn-outline-warning btn-sm rounded-pill px-3 text-dark fw-medium"
                        >
                          <i className="bi bi-star-fill text-warning me-1"></i> Rate & Review
                        </Link>
                      )}

                      <Link
                        to={`/orders/${order.id}`}
                        className="btn btn-primary btn-sm rounded-pill px-3"
                      >
                        Order Details <i className="bi bi-arrow-right ms-1"></i>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav className="d-flex justify-content-center mt-4">
            <ul className="pagination mb-0">
              <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                <button className="page-link rounded-start-pill" onClick={() => setPage(p => Math.max(1, p - 1))}>
                  Previous
                </button>
              </li>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <li key={num} className={`page-item ${page === num ? 'active' : ''}`}>
                  <button className="page-link" onClick={() => setPage(num)}>
                    {num}
                  </button>
                </li>
              ))}
              <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
                <button className="page-link rounded-end-pill" onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
                  Next
                </button>
              </li>
            </ul>
          </nav>
        )}

        {/* Confirm Cancellation Dialog */}
        <ConfirmDialog
          show={!!cancellingId}
          title="Cancel Order Confirmation"
          message={`Are you sure you want to cancel Order #${cancellingId}? This action cannot be reversed.`}
          confirmLabel={actionLoading ? 'Cancelling...' : 'Yes, Cancel Order'}
          confirmVariant="danger"
          onConfirm={confirmCancel}
          onCancel={() => setCancellingId(null)}
        />
      </div>
    </div>
  );
}
