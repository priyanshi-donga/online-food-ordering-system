import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { addressService } from '../../services/addressService';
import { orderService } from '../../services/orderService';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import {
  DELIVERY_SPEED_OPTIONS,
  validateIndianPhone,
  saveOrderMeta,
  openWhatsAppOrderBill,
} from '../../utils/whatsappAndValidation';

const SURAT_PINCODES = [
  '395001', '395002', '395003', '395004', '395005',
  '395006', '395007', '395008', '395009', '395010'
];

export default function Checkout() {
  const { cart, cartCount, cartTotal, refreshCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [deliverySpeed, setDeliverySpeed] = useState('standard');
  const [whatsappPhone, setWhatsappPhone] = useState(
    () =>
      (user?.phoneno || localStorage.getItem('last_whatsapp_phone') || '9876543210')
        .replace(/\D/g, '')
        .slice(-10)
  );
  const [sendWhatsAppBill, setSendWhatsAppBill] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [upiId, setUpiId] = useState('priya@okaxis');
  const [upiApp, setUpiApp] = useState('GPay');
  const [cardDetails, setCardDetails] = useState({
    number: '',
    name: '',
    expiry: '',
    cvv: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const phoneStatus = validateIndianPhone(whatsappPhone);
  const selectedSpeedObj =
    DELIVERY_SPEED_OPTIONS.find((s) => s.id === deliverySpeed) || DELIVERY_SPEED_OPTIONS[1];

  // Inline Add Address Modal state
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);
  const [addrForm, setAddrForm] = useState({
    house_no: 'B-101, Royal Residency',
    street: 'VIP Road',
    landmark: 'Near City Light',
    area: 'Vesu',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395007',
    is_default: true,
  });
  const [addrLoading, setAddrLoading] = useState(false);
  const [addrError, setAddrError] = useState('');

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const addrs = await addressService.getAddresses();
      setAddresses(addrs || []);
      const defaultAddr = addrs?.find((a) => a.is_default) || addrs?.[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr.id);
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load delivery addresses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    setAddrError('');

    if (!addrForm.pincode.startsWith('395') || addrForm.pincode.length !== 6) {
      setAddrError('Delivery is only available in Surat, Gujarat (Pincode must start with 395).');
      return;
    }

    try {
      setAddrLoading(true);
      const newAddr = await addressService.createAddress(addrForm);
      setShowAddAddressModal(false);
      setAddrForm({
        house_no: '',
        street: '',
        landmark: '',
        area: '',
        city: 'Surat',
        state: 'Gujarat',
        pincode: '395002',
        is_default: true,
      });

      // Reload addresses and select newly created address
      const addrs = await addressService.getAddresses();
      setAddresses(addrs || []);
      setSelectedAddressId(newAddr.id);
    } catch (err) {
      setAddrError(err.friendlyMessage || 'Could not save address. Please check inputs.');
    } finally {
      setAddrLoading(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!phoneStatus.isValid) {
      setError(phoneStatus.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!cart || cart.items.length === 0) {
      setError('Your cart is empty. Please add items before checking out.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (paymentMethod === 'UPI' && (!upiId.trim() || !upiId.includes('@'))) {
      setError('Please enter a valid UPI ID (e.g., name@okaxis or 9876543210@ybl).');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (paymentMethod === 'CARD') {
      const cleanCard = cardDetails.number.replace(/\s+/g, '');
      if (cleanCard.length < 12 || !cardDetails.name.trim() || !cardDetails.expiry.trim() || cardDetails.cvv.length < 3) {
        setError('Please fill in valid Credit/Debit Card details to complete payment.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    setSubmitting(true);
    try {
      let targetAddressId = selectedAddressId;
      if (!targetAddressId) {
        const createdAddr = await addressService.createAddress({
          house_no: addrForm.house_no || 'B-101, Royal Residency',
          street: addrForm.street || 'VIP Road',
          landmark: addrForm.landmark || '',
          area: addrForm.area || 'Vesu',
          city: 'Surat',
          state: 'Gujarat',
          pincode: addrForm.pincode || '395007',
          is_default: true,
        });
        targetAddressId = createdAddr.id;
        setAddresses([createdAddr]);
        setSelectedAddressId(createdAddr.id);
      }

      const order = await orderService.createOrder({
        address_id: Number(targetAddressId),
        payment_method: paymentMethod,
      });

      localStorage.setItem('last_whatsapp_phone', phoneStatus.digits);
      saveOrderMeta(order.id, {
        deliverySpeed,
        customerPhone: phoneStatus.digits,
        customerName: user?.name || '',
        paymentMethod,
      });

      if (sendWhatsAppBill) {
        openWhatsAppOrderBill(order, phoneStatus.digits);
      }

      await refreshCart();
      navigate(`/orders/${order.id}?justOrdered=1`);
    } catch (err) {
      setError(err.friendlyMessage || err.message || 'Checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading fullPage text="Preparing your checkout..." />;

  const items = cart?.items || [];
  if (items.length === 0) {
    return (
      <div className="container py-5 text-center">
        <div className="card border-0 rounded-4 shadow-sm p-5 bg-white my-4">
          <i className="bi bi-cart-x fs-1 text-muted"></i>
          <h4 className="fw-bold mt-3">Your cart is empty</h4>
          <p className="text-muted small">Add dishes to your cart before proceeding to checkout.</p>
          <div>
            <Link to="/menu" className="btn btn-primary rounded-pill px-4">
              Browse Royal Menu
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page py-4">
      <div className="container" style={{ maxWidth: '960px' }}>
        <h1 className="fw-bold brand-title mb-1 display-6" style={{ fontFamily: 'Playfair Display, serif' }}>
          Secure Checkout
        </h1>
        <p className="text-muted small mb-4">Complete your order with single-restaurant fast delivery in Surat</p>

        <ErrorMessage message={error} onClose={() => setError('')} />

        <form onSubmit={handlePlaceOrder}>
          <div className="row g-4">
            {/* Left Column: Address & Payment Selection */}
            <div className="col-12 col-lg-7">
              {/* Step 1: Delivery Address */}
              <div className="card border-0 rounded-4 shadow-sm bg-white p-4 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0 text-dark">
                    <span className="badge bg-primary rounded-circle me-2">1</span> Delivery Address (Surat)
                  </h5>
                  <button
                    type="button"
                    onClick={() => setShowAddAddressModal(true)}
                    className="btn btn-outline-primary btn-sm rounded-pill px-3"
                  >
                    <i className="bi bi-plus-lg me-1"></i> Add Address
                  </button>
                </div>

                {addresses.length === 0 ? (
                  <div className="p-3 bg-light rounded-4 border">
                    <div className="small fw-semibold text-primary mb-2">
                      <i className="bi bi-geo-alt-fill me-1"></i> Quick Surat Delivery Address (Auto-saved on order):
                    </div>
                    <div className="row g-2">
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-1">Flat / House No *</label>
                        <input
                          type="text"
                          className="form-control form-control-sm rounded-3"
                          value={addrForm.house_no}
                          onChange={(e) => setAddrForm({ ...addrForm, house_no: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-1">Street / Society *</label>
                        <input
                          type="text"
                          className="form-control form-control-sm rounded-3"
                          value={addrForm.street}
                          onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-1">Area (Surat) *</label>
                        <input
                          type="text"
                          className="form-control form-control-sm rounded-3"
                          value={addrForm.area}
                          onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-1">Surat Pincode *</label>
                        <select
                          className="form-select form-select-sm rounded-3"
                          value={addrForm.pincode}
                          onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                        >
                          {SURAT_PINCODES.map((pin) => (
                            <option key={pin} value={pin}>
                              {pin} (Surat)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`card border rounded-4 p-3 cursor-pointer transition-all ${
                          String(selectedAddressId) === String(addr.id)
                            ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                            : 'border-light-subtle bg-light'
                        }`}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex align-items-start gap-3">
                          <input
                            type="radio"
                            name="addressSelection"
                            className="form-check-input mt-1"
                            checked={String(selectedAddressId) === String(addr.id)}
                            onChange={() => setSelectedAddressId(addr.id)}
                          />
                          <div className="flex-grow-1">
                            <div className="d-flex align-items-center gap-2">
                              <span className="fw-bold text-dark">
                                {addr.address || `${addr.house_no || ''}, ${addr.street || ''}`}
                              </span>
                              {addr.is_default && (
                                <span className="badge bg-secondary rounded-pill px-2" style={{ fontSize: '0.65rem' }}>
                                  Default
                                </span>
                              )}
                            </div>
                            <div className="small text-secondary">
                              {addr.city}, {addr.state} - <strong>{addr.pincode}</strong>
                            </div>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {/* Customer Mobile Number for Delivery & WhatsApp Bill */}
                <div className="mt-4 pt-3 border-top">
                  <label className="form-label small fw-bold text-dark mb-1">
                    <i className="bi bi-whatsapp text-success me-1"></i>
                    Customer Mobile Number (for WhatsApp Bill & Delivery Updates) *
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-light fw-semibold">+91</span>
                    <input
                      type="tel"
                      maxLength={10}
                      className={`form-control ${
                        whatsappPhone ? (phoneStatus.isValid ? 'is-valid' : 'is-invalid') : ''
                      }`}
                      placeholder="Enter 10-digit WhatsApp mobile number"
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      required
                    />
                  </div>
                  <div className={`small mt-1 ${phoneStatus.isValid ? 'text-success' : 'text-danger'}`}>
                    <i
                      className={`bi ${
                        phoneStatus.isValid ? 'bi-check-circle-fill' : 'bi-exclamation-circle'
                      } me-1`}
                    />
                    {phoneStatus.message}
                  </div>
                  <div className="form-check mt-2">
                    <input
                      type="checkbox"
                      id="sendWhatsAppBillCheck"
                      className="form-check-input"
                      checked={sendWhatsAppBill}
                      onChange={(e) => setSendWhatsAppBill(e.target.checked)}
                    />
                    <label htmlFor="sendWhatsAppBillCheck" className="form-check-label small fw-semibold text-dark">
                      Send Order Confirmation & Itemized Bill on my WhatsApp (+91 {whatsappPhone || 'XXXXXXXXXX'})
                    </label>
                  </div>
                </div>
              </div>

              {/* Step 2: Delivery Speed Section */}
              <div className="card border-0 rounded-4 shadow-sm bg-white p-4 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0 text-dark">
                    <span className="badge bg-primary rounded-circle me-2">2</span> Delivery Speed
                  </h5>
                  <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-1 small">
                    <i className="bi bi-stopwatch me-1" /> Live Surat Kitchen Dispatch
                  </span>
                </div>

                <div className="d-flex flex-column gap-3">
                  {DELIVERY_SPEED_OPTIONS.map((sp) => {
                    const active = deliverySpeed === sp.id;
                    return (
                      <label
                        key={sp.id}
                        className={`card border rounded-4 p-3 cursor-pointer transition-all ${
                          active
                            ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                            : 'border-light-subtle bg-light'
                        }`}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex align-items-center gap-3">
                          <input
                            type="radio"
                            name="deliverySpeed"
                            className="form-check-input"
                            checked={active}
                            onChange={() => setDeliverySpeed(sp.id)}
                          />
                          <div className="flex-grow-1">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                              <span className="fw-bold text-dark d-flex align-items-center gap-2">
                                <i className={`bi ${sp.icon} fs-5`} />
                                {sp.label}
                              </span>
                              <div className="d-flex align-items-center gap-2">
                                <span className={`badge rounded-pill px-2 py-1 small ${sp.badgeColor}`}>
                                  {sp.badge}
                                </span>
                                <span className="badge bg-dark text-white rounded-pill px-3 py-1 small">
                                  <i className="bi bi-clock me-1" />
                                  {sp.time}
                                </span>
                              </div>
                            </div>
                            <div className="small text-muted mt-1">{sp.desc}</div>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Payment Method */}
              <div className="card border-0 rounded-4 shadow-sm bg-white p-4">
                <h5 className="fw-bold mb-3 text-dark">
                  <span className="badge bg-primary rounded-circle me-2">3</span> Payment Method
                </h5>

                <div className="d-flex flex-column gap-3">
                  {/* Option 1: Cash on Delivery */}
                  <label
                    className={`card border rounded-4 p-3 cursor-pointer transition-all ${
                      paymentMethod === 'COD'
                        ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                        : 'border-light-subtle bg-light'
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        className="form-check-input"
                        value="COD"
                        checked={paymentMethod === 'COD'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <div className="flex-grow-1">
                        <div className="fw-bold text-dark d-flex align-items-center justify-content-between">
                          <span className="d-flex align-items-center gap-2">
                            <i className="bi bi-cash-stack text-success fs-5"></i>
                            Cash on Delivery (COD)
                          </span>
                          <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-2 py-1 small">
                            Pay at Doorstep
                          </span>
                        </div>
                        <div className="small text-muted mt-1">
                          Pay cash upon doorstep delivery in Surat. No advance online payment required.
                        </div>
                      </div>
                    </div>
                  </label>

                  {/* Option 2: UPI Payment */}
                  <div
                    className={`card border rounded-4 p-3 transition-all ${
                      paymentMethod === 'UPI'
                        ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                        : 'border-light-subtle bg-light'
                    }`}
                  >
                    <label className="d-flex align-items-center gap-3" style={{ cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        className="form-check-input"
                        value="UPI"
                        checked={paymentMethod === 'UPI'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <div className="flex-grow-1">
                        <div className="fw-bold text-dark d-flex align-items-center justify-content-between">
                          <span className="d-flex align-items-center gap-2">
                            <i className="bi bi-phone-vibrate-fill text-primary fs-5"></i>
                            UPI (GPay / PhonePe / Paytm / BHIM)
                          </span>
                          <span className="badge bg-primary text-white rounded-pill px-2 py-1 small">
                            Instant Pay
                          </span>
                        </div>
                        <div className="small text-muted mt-1">
                          Pay instantly using any UPI app or UPI ID with zero transaction fee.
                        </div>
                      </div>
                    </label>

                    {paymentMethod === 'UPI' && (
                      <div className="mt-3 pt-3 border-top bg-white rounded-3 p-3">
                        <div className="small fw-semibold text-dark mb-2">Select UPI App:</div>
                        <div className="d-flex flex-wrap gap-2 mb-3">
                          {[
                            { name: 'GPay', suffix: '@okaxis', icon: 'bi-google' },
                            { name: 'PhonePe', suffix: '@ybl', icon: 'bi-lightning-charge-fill' },
                            { name: 'Paytm', suffix: '@paytm', icon: 'bi-wallet2' },
                            { name: 'BHIM UPI', suffix: '@upi', icon: 'bi-shield-check' },
                          ].map((app) => (
                            <button
                              key={app.name}
                              type="button"
                              onClick={() => {
                                setUpiApp(app.name);
                                const prefix = upiId.split('@')[0] || 'priya';
                                setUpiId(`${prefix}${app.suffix}`);
                              }}
                              className={`btn btn-sm rounded-pill px-3 ${
                                upiApp === app.name ? 'btn-primary text-white' : 'btn-outline-secondary'
                              }`}
                            >
                              <i className={`bi ${app.icon} me-1`} /> {app.name}
                            </button>
                          ))}
                        </div>
                        <label className="form-label small fw-semibold text-muted mb-1">Enter Your UPI ID *</label>
                        <div className="input-group">
                          <span className="input-group-text bg-light">
                            <i className="bi bi-at text-primary" />
                          </span>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. priya@okaxis or 9876543210@ybl"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                          />
                        </div>
                        <div className="small text-success mt-2">
                          <i className="bi bi-patch-check-fill me-1" />
                          Verified Merchant: <strong>Surat Rasoi Royal Kitchen (suratrasoi@okicici)</strong>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 3: Credit / Debit Card */}
                  <div
                    className={`card border rounded-4 p-3 transition-all ${
                      paymentMethod === 'CARD'
                        ? 'border-primary bg-primary bg-opacity-10 shadow-sm'
                        : 'border-light-subtle bg-light'
                    }`}
                  >
                    <label className="d-flex align-items-center gap-3" style={{ cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        className="form-check-input"
                        value="CARD"
                        checked={paymentMethod === 'CARD'}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      />
                      <div className="flex-grow-1">
                        <div className="fw-bold text-dark d-flex align-items-center justify-content-between">
                          <span className="d-flex align-items-center gap-2">
                            <i className="bi bi-credit-card-2-front-fill text-primary fs-5"></i>
                            Credit / Debit Card
                          </span>
                          <span className="badge bg-dark text-white rounded-pill px-2 py-1 small">
                            Visa • MasterCard • RuPay
                          </span>
                        </div>
                        <div className="small text-muted mt-1">
                          256-bit SSL encrypted card checkout for all major bank cards.
                        </div>
                      </div>
                    </label>

                    {paymentMethod === 'CARD' && (
                      <div className="mt-3 pt-3 border-top bg-white rounded-3 p-3">
                        <div className="row g-2">
                          <div className="col-12">
                            <label className="form-label small fw-semibold text-muted mb-1">Card Number *</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="4532 •••• •••• 8910"
                              maxLength={19}
                              value={cardDetails.number}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                                const formatted = digits.replace(/(.{4})/g, '$1 ').trim();
                                setCardDetails({ ...cardDetails, number: formatted });
                              }}
                            />
                          </div>
                          <div className="col-12">
                            <label className="form-label small fw-semibold text-muted mb-1">Name on Card *</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. PRIYA PATEL"
                              value={cardDetails.name}
                              onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                            />
                          </div>
                          <div className="col-6">
                            <label className="form-label small fw-semibold text-muted mb-1">Expiry (MM/YY) *</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="08/29"
                              maxLength={5}
                              value={cardDetails.expiry}
                              onChange={(e) => {
                                let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                                if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                                setCardDetails({ ...cardDetails, expiry: v });
                              }}
                            />
                          </div>
                          <div className="col-6">
                            <label className="form-label small fw-semibold text-muted mb-1">CVV *</label>
                            <input
                              type="password"
                              className="form-control"
                              placeholder="•••"
                              maxLength={4}
                              value={cardDetails.cvv}
                              onChange={(e) =>
                                setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="col-12 col-lg-5">
              <div className="card border-0 rounded-4 shadow-sm bg-white p-4 sticky-top" style={{ top: '90px' }}>
                <h5 className="fw-bold text-dark mb-3">Order Summary</h5>

                <div className="d-flex flex-column gap-2 mb-3 max-vh-40 overflow-auto">
                  {items.map((item) => (
                    <div key={item.id} className="d-flex justify-content-between align-items-center small py-1 border-bottom">
                      <div>
                        <span className="fw-semibold text-dark">{item.food?.name}</span>
                        <span className="text-muted ms-2">x {item.quantity}</span>
                      </div>
                      <span className="fw-semibold text-dark">₹{Number(item.item_total).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="d-flex justify-content-between text-secondary small mb-2">
                  <span>Subtotal:</span>
                  <span>₹{Number(cartTotal).toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between text-secondary small mb-2">
                  <span>Delivery Speed:</span>
                  <span className="text-dark fw-semibold">
                    {selectedSpeedObj.label} ({selectedSpeedObj.time})
                  </span>
                </div>
                <div className="d-flex justify-content-between text-secondary small mb-2">
                  <span>Delivery to Surat:</span>
                  <span className="text-success fw-bold">FREE</span>
                </div>

                <hr className="my-3" />

                <div className="d-flex justify-content-between align-items-center fs-5 fw-bold text-dark mb-4">
                  <span>Total Payable:</span>
                  <span className="text-primary">₹{Number(cartTotal).toFixed(2)}</span>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 rounded-pill py-3 fw-bold fs-6 shadow-sm"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Placing Order...
                    </span>
                  ) : (
                    <span>
                      <i className="bi bi-bag-check-fill me-2"></i> Confirm & Place Order (₹{Number(cartTotal).toFixed(2)})
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* Add Address Modal directly on Checkout */}
        {showAddAddressModal && (
          <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content rounded-4 border-0 shadow">
                <form onSubmit={handleCreateAddress}>
                  <div className="modal-header border-bottom py-3 px-4">
                    <h5 className="modal-title fw-bold text-dark">Add Surat Delivery Address</h5>
                    <button type="button" className="btn-close" onClick={() => setShowAddAddressModal(false)}></button>
                  </div>

                  <div className="modal-body p-4">
                    <ErrorMessage message={addrError} onClose={() => setAddrError('')} />

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Flat / House No *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. B-402, Royal Residency"
                          value={addrForm.house_no}
                          onChange={(e) => setAddrForm({ ...addrForm, house_no: e.target.value })}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Street / Road *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. Gaurav Path, VIP Road"
                          value={addrForm.street}
                          onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Nearby Landmark</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. Opp. Big Bazaar"
                          value={addrForm.landmark}
                          onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Area / Colony *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. Vesu / Adajan / Ring Road"
                          value={addrForm.area}
                          onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">City & State</label>
                        <input
                          type="text"
                          className="form-control rounded-3 bg-light"
                          value="Surat, Gujarat"
                          disabled
                          readOnly
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Surat Pincode (395xxx) *</label>
                        <select
                          className="form-select rounded-3"
                          value={addrForm.pincode}
                          onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                          required
                        >
                          {SURAT_PINCODES.map((pin) => (
                            <option key={pin} value={pin}>
                              {pin}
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
                      onClick={() => setShowAddAddressModal(false)}
                      disabled={addrLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4"
                      disabled={addrLoading}
                    >
                      {addrLoading ? 'Saving...' : 'Save & Select Address'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
