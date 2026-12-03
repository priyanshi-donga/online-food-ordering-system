import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import Loading from '../../components/Loading';
import ConfirmDialog from '../../components/ConfirmDialog';

const AVAILABLE_COUPONS = [
  { code: 'SURAT20', label: '20% OFF up to ₹100', type: 'percent', value: 20, maxDiscount: 100, minOrder: 149 },
  { code: 'RASOI50', label: 'Flat ₹50 OFF above ₹199', type: 'flat', value: 50, maxDiscount: 50, minOrder: 199 },
  { code: 'ROYAL15', label: '15% Royal Feast Discount', type: 'percent', value: 15, maxDiscount: 150, minOrder: 99 },
];

const COOKING_TAGS = ['Jain Preparation', 'Less Spicy', 'Extra Spicy', 'Less Oil', 'Extra Chutney'];

const Cart = () => {
  const { cart, cartCount, cartTotal, loading, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [selectedTags, setSelectedTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('surat_rasoi_cooking_tags') || '[]');
    } catch {
      return [];
    }
  });
  const [cookingNote, setCookingNote] = useState(() => localStorage.getItem('surat_rasoi_cooking_note') || '');

  const toggleTag = (tag) => {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(next);
    localStorage.setItem('surat_rasoi_cooking_tags', JSON.stringify(next));
  };

  const handleApplyCoupon = (codeStr) => {
    const clean = (codeStr || couponInput).trim().toUpperCase();
    const found = AVAILABLE_COUPONS.find((c) => c.code === clean);
    if (!found) {
      setCouponMsg('Invalid coupon code. Try SURAT20 or RASOI50.');
      setAppliedCoupon(null);
      return;
    }
    if (Number(cartTotal) < found.minOrder) {
      setCouponMsg(`Minimum order of ₹${found.minOrder} required for ${found.code}.`);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(found);
    setCouponInput(found.code);
    setCouponMsg(`Coupon ${found.code} applied!`);
  };

  const discountAmount = appliedCoupon
    ? appliedCoupon.type === 'percent'
      ? Math.min((Number(cartTotal) * appliedCoupon.value) / 100, appliedCoupon.maxDiscount)
      : appliedCoupon.value
    : 0;
  const finalTotal = Math.max(0, Number(cartTotal) - discountAmount);

  const handleClear = async () => {
    try {
      setClearing(true);
      await clearCart();
      setConfirmClearOpen(false);
    } catch (err) {
      alert('Could not clear cart.');
    } finally {
      setClearing(false);
    }
  };

  if (loading && !cart) {
    return <Loading fullPage text="Loading your cart..." />;
  }

  const items = cart?.items || [];

  return (
    <div className="cart-page py-4">
      <div className="container">
        <h1 className="fw-bold brand-title mb-1 display-6">Your Culinary Cart</h1>
        <p className="text-muted small mb-4">Review your selected dishes before placing your delivery order</p>

        {items.length === 0 ? (
          <div className="card border-0 rounded-4 shadow-sm p-5 text-center bg-white my-4">
            <div
              className="rounded-circle bg-light text-muted d-inline-flex align-items-center justify-content-center mx-auto mb-3"
              style={{ width: '80px', height: '80px' }}
            >
              <i className="bi bi-bag-x fs-1 text-primary" />
            </div>
            <h4 className="fw-bold text-dark">Your cart is currently empty</h4>
            <p className="text-muted small mb-4">
              Explore our freshly prepared vegetarian delicacies and add dishes to your feast!
            </p>
            <div>
              <Link to="/menu" className="btn btn-primary rounded-pill px-4 py-2 fw-semibold">
                <i className="bi bi-menu-button-wide me-1" /> Browse Menu
              </Link>
            </div>
          </div>
        ) : (
          <div className="row g-4">
            {/* Items Column */}
            <div className="col-12 col-lg-8">
              <div className="card border-0 rounded-4 shadow-sm bg-white overflow-hidden">
                <div className="card-header bg-white border-bottom p-4 d-flex justify-content-between align-items-center">
                  <h5 className="fw-bold mb-0">Dishes ({cartCount})</h5>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-pill px-3"
                    onClick={() => setConfirmClearOpen(true)}
                  >
                    <i className="bi bi-trash3 me-1" /> Clear Cart
                  </button>
                </div>

                <div className="card-body p-0">
                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead className="table-light small text-uppercase text-muted">
                        <tr>
                          <th className="ps-4">Dish</th>
                          <th>Price</th>
                          <th className="text-center">Quantity</th>
                          <th className="text-end pe-4">Total</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr key={item.id}>
                            <td className="ps-4 py-3">
                              <span className="fw-bold text-dark d-block">{item.food_name}</span>
                              <span className="badge bg-success bg-opacity-10 text-success small rounded-pill">
                                Pure Veg
                              </span>
                            </td>
                            <td className="text-muted fw-semibold">₹{Number(item.price).toFixed(2)}</td>
                            <td className="text-center">
                              <div className="input-group input-group-sm d-inline-flex" style={{ width: '105px' }}>
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary"
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  disabled={item.quantity <= 1}
                                >
                                  -
                                </button>
                                <span className="input-group-text bg-white fw-bold px-2 flex-grow-1 justify-content-center">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary"
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="text-end pe-4 fw-bold text-primary">
                              ₹{Number(item.item_total).toFixed(2)}
                            </td>
                            <td className="pe-3">
                              <button
                                type="button"
                                className="btn btn-link text-danger p-0"
                                onClick={() => removeFromCart(item.id)}
                                title="Remove Item"
                              >
                                <i className="bi bi-x-circle fs-5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Special Kitchen Instructions Card */}
              <div className="card border-0 rounded-4 shadow-sm bg-white p-4 mt-4">
                <h6 className="fw-bold text-dark mb-2">
                  <i className="bi bi-chat-left-heart text-primary me-2" />
                  Special Kitchen / Cooking Instructions
                </h6>
                <p className="text-muted small mb-3">Customize how our chefs prepare your order:</p>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {COOKING_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`btn btn-sm rounded-pill px-3 ${
                          active ? 'btn-primary text-white' : 'btn-light text-dark border'
                        }`}
                      >
                        <i className={`bi ${active ? 'bi-check2-circle' : 'bi-plus'} me-1`} />
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  className="form-control bg-light rounded-pill px-3 py-2 small"
                  placeholder="Any additional note for the chef? (e.g., No onion/garlic, ring doorbell softly...)"
                  value={cookingNote}
                  onChange={(e) => {
                    setCookingNote(e.target.value);
                    localStorage.setItem('surat_rasoi_cooking_note', e.target.value);
                  }}
                />
              </div>
            </div>

            {/* Order Summary Column */}
            <div className="col-12 col-lg-4">
              <div className="card border-0 rounded-4 shadow-sm bg-white p-4 sticky-top" style={{ top: '80px' }}>
                <h5 className="fw-bold mb-3 border-bottom pb-2">Order Summary</h5>

                {/* Promo Code Box */}
                <div className="mb-3 p-3 bg-light rounded-4 border">
                  <label className="small fw-bold text-dark mb-2 d-block">
                    <i className="bi bi-ticket-perforated-fill text-primary me-1" /> Apply Promo / Coupon
                  </label>
                  <div className="input-group input-group-sm mb-2">
                    <input
                      type="text"
                      className="form-control rounded-start-pill px-3 text-uppercase"
                      placeholder="Enter code (e.g. SURAT20)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-primary rounded-end-pill px-3 fw-semibold"
                      onClick={() => handleApplyCoupon()}
                    >
                      Apply
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    {AVAILABLE_COUPONS.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className={`badge border-0 rounded-pill px-2 py-1 ${
                          appliedCoupon?.code === c.code ? 'bg-success text-white' : 'bg-white text-primary border'
                        }`}
                        style={{ cursor: 'pointer', fontSize: '0.72rem' }}
                        title={c.label}
                      >
                        {c.code} ({c.label})
                      </button>
                    ))}
                  </div>
                  {couponMsg && (
                    <div className={`small mt-2 fw-semibold ${appliedCoupon ? 'text-success' : 'text-danger'}`}>
                      {couponMsg}
                    </div>
                  )}
                </div>

                <div className="d-flex justify-content-between mb-2 small text-muted">
                  <span>Items Total ({cartCount} items)</span>
                  <span>₹{Number(cartTotal).toFixed(2)}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="d-flex justify-content-between mb-2 small text-success fw-semibold">
                    <span>Promo Discount ({appliedCoupon.code})</span>
                    <span>-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="d-flex justify-content-between mb-2 small text-muted">
                  <span>Restaurant Packaging</span>
                  <span className="text-success fw-bold">FREE</span>
                </div>

                <div className="d-flex justify-content-between mb-3 small text-muted">
                  <span>Delivery in Surat</span>
                  <span className="text-success fw-bold">FREE</span>
                </div>

                <hr className="my-3 border-light-subtle" />

                <div className="d-flex justify-content-between mb-4">
                  <span className="fw-bold fs-5 text-dark">Grand Total</span>
                  <span className="fw-extrabold fs-4 text-primary">₹{finalTotal.toFixed(2)}</span>
                </div>

                {/* Surat Delivery Scope Badge */}
                <div className="alert alert-light border rounded-3 p-2 small mb-4 d-flex align-items-center text-muted">
                  <i className="bi bi-geo-alt-fill text-danger fs-5 me-2 flex-shrink-0" />
                  <div>
                    <strong>Surat Delivery Scope:</strong> Serving active Surat pincodes starting with 395xxx.
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary w-100 rounded-pill py-3 fw-bold shadow-sm"
                  onClick={() => navigate('/checkout')}
                >
                  Proceed to Checkout <i className="bi bi-arrow-right ms-1" />
                </button>

                <div className="text-center mt-3">
                  <Link to="/menu" className="text-muted small text-decoration-none">
                    <i className="bi bi-plus-circle me-1" /> Add more items
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Clear Cart Confirmation Dialog */}
        <ConfirmDialog
          isOpen={confirmClearOpen}
          title="Clear Your Cart?"
          message="Are you sure you want to remove all items from your current cart? This action cannot be undone."
          confirmText="Yes, Clear Cart"
          confirmVariant="danger"
          isLoading={clearing}
          onConfirm={handleClear}
          onCancel={() => setConfirmClearOpen(false)}
        />
      </div>
    </div>
  );
};

export default Cart;
