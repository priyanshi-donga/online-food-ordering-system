import { useState, useEffect } from 'react';
import { deliveryService } from '../../services/deliveryService';
import DeliveryNav from '../../components/DeliveryNav';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function DeliveryDashboard() {
  const [profile, setProfile] = useState(null);
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Delivered Confirmation Dialog
  const [deliverTarget, setDeliverTarget] = useState(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const [profData, ordersData] = await Promise.all([
        deliveryService.getProfile(),
        deliveryService.getAssignedOrders(),
      ]);

      setProfile(profData);
      setAssignedOrders(Array.isArray(ordersData) ? ordersData : []);
    } catch (err) {
      setError(err?.message || 'Failed to load delivery assignments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleToggleAvailability = async () => {
    if (!profile) return;
    try {
      setToggling(true);
      setError(null);
      const updated = await deliveryService.toggleAvailability(!profile.is_available);
      setProfile(updated);
      setSuccessMsg(`Your status is now ${updated.is_available ? 'Online (Available)' : 'Offline'}.`);
    } catch (err) {
      setError(err?.message || 'Failed to update duty availability.');
    } finally {
      setToggling(false);
    }
  };

  const handleAction = async (deliveryId, actionType, orderId) => {
    try {
      setActionLoadingId(deliveryId);
      setError(null);
      setSuccessMsg('');

      if (actionType === 'accept') {
        await deliveryService.acceptDelivery(deliveryId);
        setSuccessMsg(`Order #${orderId} accepted! Proceed to restaurant kitchen.`);
      } else if (actionType === 'pickup') {
        await deliveryService.pickUpDelivery(deliveryId);
        setSuccessMsg(`Order #${orderId} picked up from kitchen!`);
      } else if (actionType === 'out_for_delivery') {
        await deliveryService.outForDelivery(deliveryId);
        setSuccessMsg(`Order #${orderId} is now out for delivery! Drive safely.`);
      } else if (actionType === 'delivered') {
        await deliveryService.markDelivered(deliveryId);
        setSuccessMsg(`Order #${orderId} successfully delivered! Payment marked complete.`);
        setDeliverTarget(null);
      }

      // Refresh orders
      const refreshedOrders = await deliveryService.getAssignedOrders();
      setAssignedOrders(refreshedOrders || []);
    } catch (err) {
      setError(err?.message || `Failed to perform action on Order #${orderId}.`);
      setDeliverTarget(null);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="delivery-dashboard-page bg-light min-vh-100 pb-5">
      <DeliveryNav
        isAvailable={profile?.is_available}
        onToggleAvailability={handleToggleAvailability}
        toggling={toggling}
      />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Active Delivery Assignments
            </h1>
            <p className="text-muted small mb-0">
              Welcome back, <strong>{profile?.name}</strong>. Manage your ongoing food dispatches in Surat.
            </p>
          </div>
          <button
            onClick={fetchDashboard}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Refresh Tasks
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

        {/* Offline Alert if delivery boy is offline */}
        {profile && !profile.is_available && (
          <div className="alert alert-warning border-0 rounded-4 shadow-sm p-3 mb-4 d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-3">
              <span className="badge bg-warning text-dark p-2 rounded-circle fs-5">
                <i className="bi bi-pause-circle"></i>
              </span>
              <div>
                <strong className="d-block text-dark">You are currently OFFLINE</strong>
                <span className="small text-secondary">
                  Turn your status Online to automatically receive new delivery assignments when food is ready.
                </span>
              </div>
            </div>
            <button
              onClick={handleToggleAvailability}
              className="btn btn-dark btn-sm rounded-pill px-3"
              disabled={toggling}
            >
              Go Online Now
            </button>
          </div>
        )}

        {/* Assignments List */}
        {loading ? (
          <Loading message="Fetching assigned deliveries..." />
        ) : assignedOrders.length === 0 ? (
          <div className="card text-center p-5 border-0 shadow-sm rounded-4 bg-white">
            <div className="mb-3">
              <span className="badge bg-light p-3 rounded-circle text-info" style={{ fontSize: '2.5rem' }}>
                <i className="bi bi-bicycle"></i>
              </span>
            </div>
            <h4 className="fw-bold text-dark mb-2">No Active Deliveries</h4>
            <p className="text-muted mb-3" style={{ maxWidth: '500px', margin: '0 auto' }}>
              {profile?.is_available
                ? 'You are online and ready! As soon as the kitchen marks an order "Ready", it will appear here automatically.'
                : 'Turn your status Online above to start receiving new delivery assignments.'}
            </p>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {assignedOrders.map((order) => {
              const delivery = order.delivery;
              const deliveryId = delivery?.id;
              const dStatus = delivery?.delivery_status;
              const isCOD = order.payment?.payment_method === 'COD';
              const isLoading = actionLoadingId === deliveryId;

              return (
                <div key={order.id} className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                  <div className="card-header bg-light border-0 py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="d-flex align-items-center gap-3">
                      <span className="badge bg-dark rounded-pill px-3 py-2 fw-medium">Order #{order.id}</span>
                      <StatusBadge status={dStatus} type="delivery" />
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge bg-white text-dark border">
                        Assigned on {delivery?.assigned_at ? new Date(delivery.assigned_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="card-body p-4">
                    <div className="row g-4">
                      {/* Customer & Address Details */}
                      <div className="col-lg-6">
                        <div className="p-3 bg-light rounded-3 h-100">
                          <h6 className="fw-bold text-dark mb-3">
                            <i className="bi bi-geo-alt-fill text-danger me-2"></i> Delivery Destination (Surat)
                          </h6>
                          <div className="text-dark fw-semibold mb-1">
                            Customer: {order.user?.name || 'Customer'}
                          </div>
                          {order.user?.phoneno && (
                            <div className="mb-2">
                              <a
                                href={`tel:${order.user.phoneno}`}
                                className="btn btn-sm btn-outline-primary rounded-pill px-3"
                              >
                                <i className="bi bi-telephone-fill me-1"></i> Call {order.user.phoneno}
                              </a>
                            </div>
                          )}

                          <div className="small text-secondary mt-2">
                            {order.delivery_address_snapshot ? (
                              <>
                                <div>
                                  <strong>Address:</strong> {order.delivery_address_snapshot.house_no},{' '}
                                  {order.delivery_address_snapshot.street}
                                </div>
                                {order.delivery_address_snapshot.landmark && (
                                  <div>
                                    <strong>Landmark:</strong> {order.delivery_address_snapshot.landmark}
                                  </div>
                                )}
                                <div>
                                  <strong>Area & Pincode:</strong> {order.delivery_address_snapshot.area},{' '}
                                  {order.delivery_address_snapshot.city} - {order.delivery_address_snapshot.pincode}
                                </div>
                              </>
                            ) : (
                              'Surat, Gujarat'
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Items & Cash Collection */}
                      <div className="col-lg-6">
                        <div className="p-3 bg-light rounded-3 h-100 d-flex flex-column justify-content-between">
                          <div>
                            <h6 className="fw-bold text-dark mb-2">Order Items</h6>
                            <ul className="list-unstyled mb-3 small">
                              {order.order_items?.map((item) => (
                                <li key={item.id} className="d-flex justify-content-between py-1 border-bottom">
                                  <span>
                                    <strong>{item.quantity}x</strong> {item.food_name || `Dish #${item.food_id}`}
                                  </span>
                                  <span className="text-muted">₹{Number(item.price * item.quantity).toFixed(2)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="pt-2 border-top">
                            {isCOD ? (
                              <div className="alert alert-warning p-2 mb-0 rounded-3 d-flex justify-content-between align-items-center">
                                <span className="small fw-semibold text-dark">
                                  <i className="bi bi-cash-stack me-1"></i> Cash on Delivery:
                                </span>
                                <span className="fw-bold fs-5 text-danger">
                                  Collect ₹{Number(order.total_amount).toFixed(2)}
                                </span>
                              </div>
                            ) : (
                              <div className="alert alert-success p-2 mb-0 rounded-3 d-flex justify-content-between align-items-center">
                                <span className="small fw-semibold text-success">
                                  <i className="bi bi-credit-card-2-front me-1"></i> Paid Online:
                                </span>
                                <span className="fw-bold text-success">Do NOT collect cash</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="card-footer bg-white border-top py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="small text-muted">
                      {dStatus === 'Assigned' && 'Accept this delivery task to start heading to the restaurant kitchen.'}
                      {dStatus === 'Accepted' && 'Arrive at the restaurant and pick up the packed order.'}
                      {dStatus === 'Picked_Up' && 'Food is with you. Start delivery to customer address.'}
                      {dStatus === 'Out_for_Delivery' && 'Deliver food to customer and confirm completion.'}
                    </div>

                    <div className="d-flex gap-2">
                      {dStatus === 'Assigned' && (
                        <button
                          onClick={() => handleAction(deliveryId, 'accept', order.id)}
                          className="btn btn-primary rounded-pill px-4 shadow-sm"
                          disabled={isLoading}
                        >
                          {isLoading ? 'Accepting...' : 'Accept Order'}
                        </button>
                      )}

                      {dStatus === 'Accepted' && (
                        <button
                          onClick={() => handleAction(deliveryId, 'pickup', order.id)}
                          className="btn btn-warning text-dark fw-bold rounded-pill px-4 shadow-sm"
                          disabled={isLoading}
                        >
                          {isLoading ? 'Updating...' : 'Pick Up From Restaurant'}
                        </button>
                      )}

                      {dStatus === 'Picked_Up' && (
                        <button
                          onClick={() => handleAction(deliveryId, 'out_for_delivery', order.id)}
                          className="btn btn-info text-white fw-bold rounded-pill px-4 shadow-sm"
                          disabled={isLoading}
                        >
                          {isLoading ? 'Starting...' : 'Start Delivery (Out for Delivery)'}
                        </button>
                      )}

                      {dStatus === 'Out_for_Delivery' && (
                        <button
                          onClick={() => setDeliverTarget({ deliveryId, orderId: order.id, isCOD, amount: order.total_amount })}
                          className="btn btn-success fw-bold rounded-pill px-4 shadow-sm"
                          disabled={isLoading}
                        >
                          <i className="bi bi-check2-circle me-1"></i> Confirm Delivered
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Confirm Delivered Dialog */}
        <ConfirmDialog
          show={!!deliverTarget}
          title="Confirm Delivery Completion"
          message={
            deliverTarget?.isCOD
              ? `Have you handed the food to the customer and collected exact cash ₹${Number(
                  deliverTarget?.amount
                ).toFixed(2)}? Marking as delivered will complete the order and record payment.`
              : `Confirm that Order #${deliverTarget?.orderId} has been successfully handed to the customer?`
          }
          confirmLabel={actionLoadingId ? 'Completing...' : 'Yes, Confirm Delivered'}
          confirmVariant="success"
          onConfirm={() =>
            handleAction(deliverTarget.deliveryId, 'delivered', deliverTarget.orderId)
          }
          onCancel={() => setDeliverTarget(null)}
        />
      </div>
    </div>
  );
}
