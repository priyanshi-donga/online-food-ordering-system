import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { useCart } from '../../context/CartContext';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';
import {
  DELIVERY_SPEED_OPTIONS,
  getOrderMeta,
  openWhatsAppOrderBill,
} from '../../utils/whatsappAndValidation';

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [returningPayment, setReturningPayment] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchOrder = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setRefreshing(true);
      setError(null);
      const data = await orderService.getOrderById(id);
      setOrder(data);
    } catch (err) {
      setError(err?.message || `Failed to fetch details for Order #${id}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(() => {
      fetchOrder(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [id]);

  const handleReorder = async () => {
    if (!order?.order_items?.length) return;
    try {
      setReordering(true);
      for (const item of order.order_items) {
        if (item.food_id) {
          await addToCart(item.food_id, item.quantity || 1);
        }
      }
      navigate('/cart');
    } catch {
      setError('Some items could not be re-added to cart.');
    } finally {
      setReordering(false);
    }
  };

  const handlePrintInvoice = () => {
    if (!order) return;
    const win = window.open('', '_blank', 'width=800,height=700');
    if (!win) return;
    const itemsHtml = (order.order_items || [])
      .map(
        (item, idx) => `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #eee;">${idx + 1}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;">${item.food_name || 'Food #' + item.food_id}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">₹${Number(item.price).toFixed(2)}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;font-weight:bold;">₹${Number(item.price * item.quantity).toFixed(2)}</td>
        </tr>`
      )
      .join('');
    const addr = order.delivery_address_snapshot
      ? `${order.delivery_address_snapshot.house_no}, ${order.delivery_address_snapshot.street}, ${order.delivery_address_snapshot.area}, ${order.delivery_address_snapshot.city} - ${order.delivery_address_snapshot.pincode}`
      : 'Surat, Gujarat';
    win.document.write(`
      <html>
        <head>
          <title>Invoice - Order #${order.id} - Surat Rasoi</title>
        </head>
        <body style="font-family:Arial,sans-serif;padding:30px;color:#222;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #d84315;padding-bottom:15px;margin-bottom:20px;">
            <div>
              <h1 style="margin:0;color:#d84315;">Surat Rasoi</h1>
              <p style="margin:4px 0 0;color:#666;font-size:13px;">Royal Indian Kitchen • Surat, Gujarat | GSTIN: 24AABCS1429B1Z5</p>
            </div>
            <div style="text-align:right;">
              <h3 style="margin:0;">TAX INVOICE</h3>
              <p style="margin:4px 0 0;font-size:13px;"><strong>Order ID:</strong> #${order.id}</p>
              <p style="margin:2px 0 0;font-size:13px;"><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</p>
            </div>
          </div>
          <div style="margin-bottom:20px;font-size:14px;">
            <p style="margin:4px 0;"><strong>Order Status:</strong> ${order.status?.replace(/_/g, ' ')}</p>
            <p style="margin:4px 0;"><strong>Payment Method:</strong> ${order.payment?.payment_method || 'COD'} (${order.payment?.payment_status || 'Pending'})</p>
            <p style="margin:4px 0;"><strong>Delivery Address:</strong> ${addr}</p>
          </div>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
            <thead>
              <tr style="background:#fff3e0;color:#d84315;">
                <th style="padding:10px;text-align:left;">#</th>
                <th style="padding:10px;text-align:left;">Dish Name</th>
                <th style="padding:10px;text-align:center;">Qty</th>
                <th style="padding:10px;text-align:right;">Unit Price</th>
                <th style="padding:10px;text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <div style="text-align:right;font-size:16px;border-top:2px solid #eee;padding-top:12px;">
            <p style="margin:4px 0;">Delivery Charges: <strong style="color:green;">FREE</strong></p>
            <p style="margin:6px 0;font-size:20px;color:#d84315;"><strong>Grand Total: ₹${Number(order.total_amount).toFixed(2)}</strong></p>
          </div>
          <p style="text-align:center;margin-top:40px;color:#888;font-size:12px;">Thank you for ordering from Surat Rasoi! Pure Veg • Authentic Taste of Surat.</p>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleCancelOrder = async () => {
    try {
      setActionLoading(true);
      await orderService.cancelOrder(id);
      setSuccessMsg('Your order has been cancelled. You can now click "Payment Return" to claim your refund.');
      setShowCancelDialog(false);
      fetchOrder(true);
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Could not cancel order.');
      setShowCancelDialog(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnPayment = async () => {
    try {
      setReturningPayment(true);
      setError(null);
      await orderService.returnPayment(id);
      setSuccessMsg(
        `Payment Return of ₹${Number(order?.total_amount || 0).toFixed(2)} processed successfully! Amount refunded.`
      );
      fetchOrder(true);
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Could not process payment return.');
    } finally {
      setReturningPayment(false);
    }
  };

  // Status Stepper configuration
  const steps = [
    { key: 'Pending', label: 'Order Placed', icon: 'bi-cart-check' },
    { key: 'Confirmed', label: 'Confirmed', icon: 'bi-check2-circle' },
    { key: 'Preparing', label: 'In Kitchen', icon: 'bi-fire' },
    { key: 'Ready', label: 'Food Ready', icon: 'bi-box2-heart' },
    { key: 'Out_for_Delivery', label: 'Out for Delivery', icon: 'bi-bicycle' },
    { key: 'Delivered', label: 'Delivered', icon: 'bi-house-heart' },
  ];

  const getStepIndex = (status) => {
    switch (status) {
      case 'Pending': return 0;
      case 'Confirmed': return 1;
      case 'Preparing': return 2;
      case 'Ready': return 3;
      case 'Out_for_Delivery': return 4;
      case 'Delivered': return 5;
      default: return -1;
    }
  };

  const currentStep = order ? getStepIndex(order.status) : 0;
  const isCancelled = order?.status === 'Cancelled';
  const canCancel = order && !['Delivered', 'Cancelled'].includes(order.status);
  const payStatus =
    order?.payment?.status || order?.payment?.payment_status || order?.payment_status;
  const isRefunded = payStatus === 'Refunded';
  const orderMeta = getOrderMeta(order?.id) || {};
  const speedInfo =
    DELIVERY_SPEED_OPTIONS.find((s) => s.id === orderMeta.deliverySpeed) ||
    DELIVERY_SPEED_OPTIONS[1];

  return (
    <div className="order-details-page py-5">
      <div className="container" style={{ maxWidth: '960px' }}>
        {/* Navigation Breadcrumb */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <Link to="/orders" className="btn btn-outline-secondary btn-sm rounded-pill px-3">
            <i className="bi bi-arrow-left me-1"></i> Back to Orders
          </Link>
          <button
            onClick={() => fetchOrder(true)}
            className="btn btn-light btn-sm rounded-pill px-3 border"
            disabled={refreshing || loading}
          >
            <i className={`bi bi-arrow-clockwise me-1 ${refreshing ? 'spin' : ''}`}></i>
            {refreshing ? 'Updating...' : 'Refresh Status'}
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

        {loading ? (
          <Loading message="Loading order details..." />
        ) : !order ? (
          <div className="card text-center p-5 border-0 shadow-sm rounded-4">
            <h4>Order Not Found</h4>
            <p className="text-muted">Could not find order #{id}.</p>
            <Link to="/orders" className="btn btn-primary rounded-pill px-4 align-self-center">
              View All Orders
            </Link>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {/* Header Card */}
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <h2 className="h4 fw-bold text-dark mb-0">Order #{order.id}</h2>
                    <StatusBadge status={order.status} type="order" />
                    {order.payment && <StatusBadge status={order.payment.payment_status} type="payment" />}
                  </div>
                  <div className="text-muted small">
                    Placed on: {new Date(order.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openWhatsAppOrderBill(order)}
                    className="btn btn-success btn-sm rounded-pill px-3 fw-semibold shadow-sm"
                  >
                    <i className="bi bi-whatsapp me-1"></i> WhatsApp Bill
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintInvoice}
                    className="btn btn-outline-dark btn-sm rounded-pill px-3"
                  >
                    <i className="bi bi-printer me-1"></i> Print / Invoice
                  </button>
                  <button
                    type="button"
                    onClick={handleReorder}
                    disabled={reordering}
                    className="btn btn-outline-primary btn-sm rounded-pill px-3"
                  >
                    <i className="bi bi-arrow-repeat me-1"></i>
                    {reordering ? 'Adding...' : 'Reorder Items'}
                  </button>
                  {canCancel && (
                    <button
                      onClick={() => setShowCancelDialog(true)}
                      className="btn btn-outline-danger btn-sm rounded-pill px-3"
                    >
                      <i className="bi bi-x-circle me-1"></i> Cancel Order
                    </button>
                  )}
                  {isCancelled && !isRefunded && (
                    <button
                      type="button"
                      onClick={handleReturnPayment}
                      disabled={returningPayment}
                      className="btn btn-success btn-sm rounded-pill px-3 fw-semibold shadow-sm"
                    >
                      <i className="bi bi-cash-coin me-1"></i>
                      {returningPayment
                        ? 'Returning Payment...'
                        : `Payment Return (₹${Number(order.total_amount).toFixed(2)})`}
                    </button>
                  )}
                  {!isCancelled && (
                    <Link
                      to={`/reviews?orderId=${order.id}`}
                      className="btn btn-warning btn-sm rounded-pill px-3 text-dark fw-medium"
                    >
                      <i className="bi bi-star-fill me-1"></i> Write Review
                    </Link>
                  )}
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="mt-4 pt-3 border-top">
                {isCancelled ? (
                  <div className="d-flex flex-column gap-3">
                    <div className="alert alert-danger rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-3 mb-0">
                      <div className="d-flex align-items-center gap-3">
                        <i className="bi bi-x-octagon-fill fs-3"></i>
                        <div>
                          <h6 className="fw-bold mb-1">Order Cancelled</h6>
                          <p className="mb-0 small">This order has been cancelled and will not be prepared or delivered.</p>
                        </div>
                      </div>
                      {!isRefunded && (
                        <button
                          type="button"
                          onClick={handleReturnPayment}
                          disabled={returningPayment}
                          className="btn btn-success rounded-pill px-4 py-2 fw-bold shadow-sm"
                        >
                          <i className="bi bi-cash-coin me-1"></i>
                          {returningPayment
                            ? 'Processing Return...'
                            : `Claim Payment Return (₹${Number(order.total_amount).toFixed(2)})`}
                        </button>
                      )}
                    </div>
                    {isRefunded && (
                      <div className="alert alert-success rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2 mb-0">
                        <div>
                          <h6 className="fw-bold mb-1">
                            <i className="bi bi-check-circle-fill me-2"></i>
                            Payment Returned / Refunded Successfully
                          </h6>
                          <div className="small">
                            Amount <strong>₹{Number(order.total_amount).toFixed(2)}</strong> has been returned to your account.
                            {order.payment?.transaction_id && (
                              <span className="ms-2 badge bg-white text-success border">
                                Ref: {order.payment.transaction_id}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="badge bg-success rounded-pill px-3 py-2">Refund Completed</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                      <h6 className="text-muted small text-uppercase fw-semibold mb-0">
                        Live Order Tracking
                      </h6>
                      <span className="badge bg-light text-dark border rounded-pill px-3 py-2">
                        <i className={`bi ${speedInfo.icon} me-1`} />
                        {speedInfo.label}: <strong>{speedInfo.time}</strong>
                      </span>
                    </div>
                    <div className="row g-2 text-center">
                      {steps.map((st, idx) => {
                        const isDone = currentStep >= idx;
                        const isCurrent = currentStep === idx;
                        return (
                          <div key={st.key} className="col-4 col-md-2">
                            <div
                              className={`p-2 rounded-3 text-center transition-all ${
                                isCurrent
                                  ? 'bg-primary text-white shadow-sm'
                                  : isDone
                                  ? 'bg-light text-success fw-medium'
                                  : 'bg-light text-muted opacity-50'
                              }`}
                            >
                              <div className="mb-1" style={{ fontSize: '1.25rem' }}>
                                <i className={`bi ${isDone && !isCurrent ? 'bi-check-circle-fill' : st.icon}`}></i>
                              </div>
                              <div style={{ fontSize: '0.75rem' }} className="fw-semibold">
                                {st.label}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Assignment Card */}
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-bicycle me-2 text-primary"></i> Delivery Status
              </h5>
              {order.delivery ? (
                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="p-3 bg-light rounded-3">
                      <div className="small text-muted mb-1">Delivery Partner</div>
                      <div className="fw-bold text-dark fs-6">
                        {order.delivery.delivery_boy?.name || 'Assigned Delivery Partner'}
                      </div>
                      {order.delivery.delivery_boy?.phoneno && (
                        <div className="small text-muted mt-1">
                          <i className="bi bi-telephone me-1"></i>
                          <a href={`tel:${order.delivery.delivery_boy.phoneno}`} className="text-decoration-none">
                            {order.delivery.delivery_boy.phoneno}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="p-3 bg-light rounded-3">
                      <div className="small text-muted mb-1">Current Delivery Stage</div>
                      <div>
                        <StatusBadge status={order.delivery.delivery_status} type="delivery" />
                      </div>
                      <div className="small text-muted mt-2">
                        {order.delivery.delivery_status === 'Assigned' && 'Delivery partner has received your order request.'}
                        {order.delivery.delivery_status === 'Accepted' && 'Delivery partner has accepted and is heading to restaurant.'}
                        {order.delivery.delivery_status === 'Picked_Up' && 'Food picked up from restaurant kitchen.'}
                        {order.delivery.delivery_status === 'Out_for_Delivery' && 'Rider is on the way to your address in Surat!'}
                        {order.delivery.delivery_status === 'Delivered' && 'Order successfully delivered. Enjoy your meal!'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-light rounded-3 text-secondary small">
                  {order.status === 'Ready' ? (
                    <div className="d-flex align-items-center gap-2 text-primary">
                      <div className="spinner-border spinner-border-sm" role="status"></div>
                      <span>Food is ready! Kitchen backend is automatically assigning an available delivery partner...</span>
                    </div>
                  ) : order.status === 'Preparing' ? (
                    <span>Food is currently being freshly prepared in the kitchen. A delivery partner will be automatically assigned once ready.</span>
                  ) : order.status === 'Cancelled' ? (
                    <span>No delivery assigned (Order cancelled).</span>
                  ) : (
                    <span>Delivery partner will be assigned automatically when your food is ready.</span>
                  )}
                </div>
              )}
            </div>

            {/* Order Items & Price Summary */}
            <div className="row g-4">
              <div className="col-lg-7">
                <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                  <h5 className="fw-bold text-dark mb-3">Dishes Ordered</h5>
                  <div className="table-responsive">
                    <table className="table table-borderless align-middle mb-0">
                      <thead className="border-bottom text-muted small">
                        <tr>
                          <th>Item</th>
                          <th className="text-center">Qty</th>
                          <th className="text-end">Price</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.order_items?.map((item) => (
                          <tr key={item.id} className="border-bottom">
                            <td>
                              <div className="fw-medium text-dark">{item.food_name || `Food #${item.food_id}`}</div>
                            </td>
                            <td className="text-center">{item.quantity}</td>
                            <td className="text-end text-muted small">₹{Number(item.price).toFixed(2)}</td>
                            <td className="text-end fw-semibold text-dark">
                              ₹{Number(item.price * item.quantity).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Calculations */}
                  <div className="mt-4 pt-3 border-top">
                    <div className="d-flex justify-content-between text-muted small mb-2">
                      <span>Items Subtotal:</span>
                      <span>₹{Number(order.total_amount).toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between text-muted small mb-2">
                      <span>Delivery Fee (Surat):</span>
                      <span className="text-success fw-medium">FREE</span>
                    </div>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-between fs-5 fw-bold text-dark">
                      <span>Grand Total:</span>
                      <span className="text-primary">₹{Number(order.total_amount).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Delivery Address & Payment Summary */}
              <div className="col-lg-5">
                <div className="d-flex flex-column gap-4">
                  {/* Delivery Address */}
                  <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
                    <h6 className="fw-bold text-dark mb-2">
                      <i className="bi bi-geo-alt me-2 text-primary"></i> Delivery Location
                    </h6>
                    {order.delivery_address_snapshot ? (
                      <div className="text-secondary small">
                        <div className="text-dark fw-semibold mb-1">
                          {order.delivery_address_snapshot.house_no}, {order.delivery_address_snapshot.street}
                        </div>
                        {order.delivery_address_snapshot.landmark && (
                          <div>Near: {order.delivery_address_snapshot.landmark}</div>
                        )}
                        <div>
                          {order.delivery_address_snapshot.area}, {order.delivery_address_snapshot.city} - {order.delivery_address_snapshot.pincode}
                        </div>
                        <div className="mt-2 text-success fw-medium">
                          <i className="bi bi-check2-circle me-1"></i> Verified Surat Address
                        </div>
                      </div>
                    ) : (
                      <div className="text-muted small">Address details unavailable.</div>
                    )}
                  </div>

                  {/* Payment Details */}
                  <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
                    <h6 className="fw-bold text-dark mb-2">
                      <i className="bi bi-credit-card me-2 text-primary"></i> Payment Summary
                    </h6>
                    <div className="text-secondary small">
                      <div className="d-flex justify-content-between mb-2">
                        <span>Payment Method:</span>
                        <strong className="text-dark">
                          {order.payment?.payment_method === 'COD' ? 'Cash on Delivery (COD)' : order.payment?.payment_method || 'Cash on Delivery'}
                        </strong>
                      </div>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span>Status:</span>
                        {order.payment && <StatusBadge status={order.payment.payment_status} type="payment" />}
                      </div>
                      {order.payment?.payment_method === 'COD' && order.payment?.payment_status === 'Pending' && (
                        <div className="alert alert-warning p-2 mt-2 mb-0 small rounded-3">
                          <i className="bi bi-info-circle me-1"></i>
                          Please keep exact cash ₹{Number(order.total_amount).toFixed(2)} ready upon delivery.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Cancellation Dialog */}
        <ConfirmDialog
          show={showCancelDialog}
          title="Confirm Order Cancellation"
          message={`Are you sure you want to cancel Order #${id}? Once cancelled, this cannot be undone.`}
          confirmLabel={actionLoading ? 'Cancelling...' : 'Yes, Cancel Order'}
          confirmVariant="danger"
          onConfirm={handleCancelOrder}
          onCancel={() => setShowCancelDialog(false)}
        />
      </div>
    </div>
  );
}
