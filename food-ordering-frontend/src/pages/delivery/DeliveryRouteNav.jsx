import { useState, useEffect } from 'react';
import { deliveryService } from '../../services/deliveryService';
import DeliveryNav from '../../components/DeliveryNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function DeliveryRouteNav() {
  const [profile, setProfile] = useState(null);
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checklist, setChecklist] = useState({
    foodPacked: false,
    hotBagSealed: false,
    billCopyIncluded: false,
    spoonsCondiments: false,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [profData, ordersData] = await Promise.all([
        deliveryService.getProfile(),
        deliveryService.getAssignedOrders(),
      ]);
      setProfile(profData);
      const orders = Array.isArray(ordersData) ? ordersData : [];
      setAssignedOrders(orders);
      if (orders.length > 0 && !selectedOrderId) {
        setSelectedOrderId(orders[0].id);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load active navigation orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const activeOrder = assignedOrders.find((o) => String(o.id) === String(selectedOrderId));
  const address = activeOrder?.delivery_address_snapshot;

  const fullAddressString = address
    ? `${address.house_no}, ${address.street}, ${address.landmark ? address.landmark + ', ' : ''}${address.area}, ${address.city}, Gujarat ${address.pincode}`
    : 'Surat, Gujarat';

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    fullAddressString
  )}`;

  return (
    <div className="delivery-route-nav-page bg-light min-vh-100 pb-5">
      <DeliveryNav isAvailable={profile?.is_available} />

      <div className="container" style={{ maxWidth: '960px' }}>
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Route Navigator & Delivery Assistant
            </h1>
            <p className="text-muted small mb-0">
              Turn-by-turn Surat destination details, direct maps link, and pre-departure checklist
            </p>
          </div>
          <button
            onClick={fetchData}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Refresh Orders
          </button>
        </div>

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {loading ? (
          <Loading message="Loading navigation assistant..." />
        ) : assignedOrders.length === 0 ? (
          <div className="card text-center p-5 border-0 shadow-sm rounded-4 bg-white">
            <div className="mb-3">
              <span className="badge bg-light text-info p-3 rounded-circle fs-1">
                <i className="bi bi-compass"></i>
              </span>
            </div>
            <h4 className="fw-bold text-dark mb-2">No Active Order to Navigate</h4>
            <p className="text-muted mb-0">
              When an order is assigned to you by the kitchen backend, select it here for map navigation and customer contact.
            </p>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {/* Order Selector */}
            <div className="card border-0 shadow-sm rounded-4 bg-white p-3">
              <div className="row align-items-center g-2">
                <div className="col-md-3">
                  <label className="fw-semibold text-secondary small mb-0">Select Active Order:</label>
                </div>
                <div className="col-md-9">
                  <select
                    className="form-select rounded-3"
                    value={selectedOrderId}
                    onChange={(e) => {
                      setSelectedOrderId(e.target.value);
                      setChecklist({
                        foodPacked: false,
                        hotBagSealed: false,
                        billCopyIncluded: false,
                        spoonsCondiments: false,
                      });
                    }}
                  >
                    {assignedOrders.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        Order #{ord.id} - {ord.user?.name || 'Customer'} (₹{ord.total_amount}) • {ord.delivery?.delivery_status?.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Active Order Details */}
            {activeOrder && (
              <div className="row g-4">
                {/* Destination & Maps */}
                <div className="col-lg-7">
                  <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="fw-bold text-dark mb-0">
                        <i className="bi bi-geo-alt-fill text-danger me-2"></i>
                        Customer Location
                      </h5>
                      <span className="badge bg-danger bg-opacity-10 text-danger rounded-pill px-3 py-1">
                        Surat Territory
                      </span>
                    </div>

                    <div className="p-3 bg-light rounded-3 mb-4">
                      <div className="fw-bold text-dark fs-5 mb-1">
                        {activeOrder.user?.name || 'Customer'}
                      </div>
                      <div className="text-dark fw-medium">
                        {address ? `${address.house_no}, ${address.street}` : 'Surat'}
                      </div>
                      {address?.landmark && (
                        <div className="small text-secondary mt-1">
                          <strong>Landmark:</strong> {address.landmark}
                        </div>
                      )}
                      <div className="small text-secondary">
                        <strong>Area & Pincode:</strong> {address?.area}, {address?.city} - {address?.pincode}
                      </div>
                    </div>

                    {/* Navigation Buttons */}
                    <div className="d-flex flex-wrap gap-2 mb-4">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary rounded-pill px-4 flex-grow-1 shadow-sm"
                      >
                        <i className="bi bi-map me-2"></i> Open in Google Maps
                      </a>

                      {activeOrder.user?.phoneno && (
                        <a
                          href={`tel:${activeOrder.user.phoneno}`}
                          className="btn btn-outline-success rounded-pill px-4 flex-grow-1"
                        >
                          <i className="bi bi-telephone-fill me-2"></i> Call Customer
                        </a>
                      )}
                    </div>

                    {/* Cash on Delivery Notice */}
                    {activeOrder.payment?.payment_method === 'COD' ? (
                      <div className="alert alert-warning p-3 mb-0 rounded-3">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <strong className="d-block text-dark">
                              <i className="bi bi-cash-coin me-1"></i> Cash on Delivery
                            </strong>
                            <span className="small text-secondary">
                              Collect exact cash from customer before handing over the food package.
                            </span>
                          </div>
                          <span className="fw-bold fs-4 text-danger ms-3">
                            ₹{Number(activeOrder.total_amount).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="alert alert-success p-3 mb-0 rounded-3 small">
                        <i className="bi bi-check-circle-fill me-1"></i>
                        Order is <strong>Pre-Paid Online</strong>. Do not collect any cash at the doorstep.
                      </div>
                    )}
                  </div>
                </div>

                {/* Pre-Departure Packing Checklist */}
                <div className="col-lg-5">
                  <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                    <h5 className="fw-bold text-dark mb-3">
                      <i className="bi bi-check2-square me-2 text-primary"></i>
                      Kitchen Departure Checklist
                    </h5>
                    <p className="text-muted small mb-3">
                      Verify items before leaving the Surat Rasoi central kitchen:
                    </p>

                    <div className="d-flex flex-column gap-3 mb-4">
                      <div className="form-check">
                        <input
                          className="form-check-input cursor-pointer"
                          type="checkbox"
                          id="chk1"
                          checked={checklist.foodPacked}
                          onChange={(e) => setChecklist({ ...checklist, foodPacked: e.target.checked })}
                        />
                        <label className="form-check-label small fw-semibold cursor-pointer text-dark" htmlFor="chk1">
                          All {activeOrder.order_items?.length || 0} dishes packed securely
                        </label>
                      </div>

                      <div className="form-check">
                        <input
                          className="form-check-input cursor-pointer"
                          type="checkbox"
                          id="chk2"
                          checked={checklist.hotBagSealed}
                          onChange={(e) => setChecklist({ ...checklist, hotBagSealed: e.target.checked })}
                        />
                        <label className="form-check-label small fw-semibold cursor-pointer text-dark" htmlFor="chk2">
                          Thermal insulated hot-bag zipped
                        </label>
                      </div>

                      <div className="form-check">
                        <input
                          className="form-check-input cursor-pointer"
                          type="checkbox"
                          id="chk3"
                          checked={checklist.billCopyIncluded}
                          onChange={(e) => setChecklist({ ...checklist, billCopyIncluded: e.target.checked })}
                        />
                        <label className="form-check-label small fw-semibold cursor-pointer text-dark" htmlFor="chk3">
                          Customer order invoice attached
                        </label>
                      </div>

                      <div className="form-check">
                        <input
                          className="form-check-input cursor-pointer"
                          type="checkbox"
                          id="chk4"
                          checked={checklist.spoonsCondiments}
                          onChange={(e) => setChecklist({ ...checklist, spoonsCondiments: e.target.checked })}
                        />
                        <label className="form-check-label small fw-semibold cursor-pointer text-dark" htmlFor="chk4">
                          Chutneys, sambar & cutlery included
                        </label>
                      </div>
                    </div>

                    {/* Dishes summary */}
                    <div className="pt-3 border-top">
                      <h6 className="fw-bold text-dark small mb-2">Order Dishes:</h6>
                      <ul className="list-unstyled mb-0 small text-secondary">
                        {activeOrder.order_items?.map((item) => (
                          <li key={item.id} className="d-flex justify-content-between py-1">
                            <span>
                              <strong>{item.quantity}x</strong> {item.food_name || `Dish #${item.food_id}`}
                            </span>
                            <span>₹{Number(item.price * item.quantity).toFixed(2)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
