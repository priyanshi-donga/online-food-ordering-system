import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { reviewService } from '../../services/reviewService';
import { orderService } from '../../services/orderService';
import { foodService } from '../../services/foodService';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';

const QUICK_REVIEW_TAGS = [
  'Delicious Authentic Taste! 😋',
  'Steaming Hot & Fresh 🔥',
  'Fast Surat Delivery ⚡',
  '100% Pure Veg & Hygienic 🌿',
  'Great Packaging & Quantity 📦',
  'Value for Money 💯',
];

export default function Reviews() {
  const [searchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get('orderId');

  const [reviews, setReviews] = useState([]);
  const [userOrders, setUserOrders] = useState([]);
  const [allFoods, setAllFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [selectedOrderId, setSelectedOrderId] = useState(preselectedOrderId || '');
  const [selectedFoodId, setSelectedFoodId] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit / Delete state
  const [editingReview, setEditingReview] = useState(null);
  const [deleteReviewId, setDeleteReviewId] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [revs, ordersRes, foodsRes] = await Promise.all([
        reviewService.getMyReviews().catch(() => []),
        orderService.getMyOrders({ size: 50 }).catch(() => ({ items: [] })),
        foodService.getFoods({ size: 50 }).catch(() => ({ items: [] })),
      ]);

      setReviews(Array.isArray(revs) ? revs : []);
      const orderItems = ordersRes?.items || (Array.isArray(ordersRes) ? ordersRes : []);
      setUserOrders(orderItems);

      const menuItems = foodsRes?.items || (Array.isArray(foodsRes) ? foodsRes : []);
      setAllFoods(menuItems);

      if (preselectedOrderId && orderItems.some((o) => String(o.id) === String(preselectedOrderId))) {
        setSelectedOrderId(String(preselectedOrderId));
      } else if (orderItems.length > 0 && !selectedOrderId) {
        setSelectedOrderId(String(orderItems[0].id));
      }
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to load reviews and orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [preselectedOrderId]);

  // Available dishes for selected order (with fallback to all menu dishes)
  const currentOrder = userOrders.find((o) => String(o.id) === String(selectedOrderId));
  const orderDishes = (currentOrder?.order_items || currentOrder?.items || []).map((item) => ({
    food_id: item.food_id || item.id,
    food_name: item.food_name || item.name || `Dish #${item.food_id || item.id}`,
  }));
  const fallbackDishes = allFoods.map((f) => ({
    food_id: f.id,
    food_name: f.name,
  }));
  const availableFoods = orderDishes.length > 0 ? orderDishes : fallbackDishes;

  // Update selectedFoodId if list changes
  useEffect(() => {
    if (availableFoods.length > 0 && !availableFoods.some((f) => String(f.food_id) === String(selectedFoodId))) {
      setSelectedFoodId(String(availableFoods[0].food_id));
    }
  }, [selectedOrderId, availableFoods]);

  const handleAddTag = (tag) => {
    setComment((prev) => {
      if (prev.includes(tag)) return prev;
      return prev ? `${prev.trim()} • ${tag}` : tag;
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedOrderId || !selectedFoodId) {
      setError('Please select an order and a dish to review.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg('');

      if (editingReview) {
        await reviewService.updateReview(editingReview.id, {
          rating: Number(rating),
          comment: comment.trim() || undefined,
        });
        setSuccessMsg('Review updated successfully!');
        setEditingReview(null);
      } else {
        await reviewService.createReview({
          order_id: Number(selectedOrderId),
          food_id: Number(selectedFoodId),
          rating: Number(rating),
          comment: comment.trim() || undefined,
        });
        setSuccessMsg('Thank you for sharing your review!');
      }

      setComment('');
      setRating(5);
      fetchData();
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Could not submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (rev) => {
    setEditingReview(rev);
    setRating(rev.rating);
    setComment(rev.comment || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingReview(null);
    setRating(5);
    setComment('');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteReviewId) return;
    try {
      await reviewService.deleteReview(deleteReviewId);
      setSuccessMsg('Review deleted.');
      setDeleteReviewId(null);
      fetchData();
    } catch (err) {
      setError(err?.message || 'Failed to delete review.');
      setDeleteReviewId(null);
    }
  };

  return (
    <div className="reviews-page py-5">
      <div className="container" style={{ maxWidth: '960px' }}>
        {/* Page Title */}
        <div className="mb-4">
          <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
            Ratings & Reviews
          </h1>
          <p className="text-muted small mb-0">Share your royal culinary experience from delivered orders</p>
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
          <Loading message="Loading reviews..." />
        ) : (
          <div className="row g-4">
            {/* Left Column: Review Form */}
            <div className="col-lg-5">
              <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
                <h5 className="fw-bold text-dark mb-3">
                  {editingReview ? (
                    <span>
                      <i className="bi bi-pencil-square me-2 text-primary"></i> Edit Review
                    </span>
                  ) : (
                    <span>
                      <i className="bi bi-star-fill me-2 text-warning"></i> Write a Review
                    </span>
                  )}
                </h5>

                {userOrders.length === 0 && !editingReview ? (
                  <div className="alert alert-light border rounded-3 p-3 small text-muted">
                    <i className="bi bi-info-circle me-1 text-primary"></i>
                    You have not placed any orders yet. Place an order first to rate and review your favourite dishes!
                    <div className="mt-2">
                      <Link to="/menu" className="btn btn-outline-primary btn-sm rounded-pill">
                        Order Food
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview}>
                    {!editingReview && (
                      <>
                        <div className="mb-3">
                          <label className="form-label small fw-semibold text-secondary">
                            Select Your Order
                          </label>
                          <select
                            className="form-select rounded-3"
                            value={selectedOrderId}
                            onChange={(e) => setSelectedOrderId(e.target.value)}
                            required
                          >
                            <option value="">-- Choose Order --</option>
                            {userOrders.map((ord) => (
                              <option key={ord.id} value={ord.id}>
                                Order #{ord.id} ({ord.status?.replace(/_/g, ' ')}) - ₹{ord.total_amount}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="mb-3">
                          <label className="form-label small fw-semibold text-secondary">
                            Select Dish
                          </label>
                          <select
                            className="form-select rounded-3"
                            value={selectedFoodId}
                            onChange={(e) => setSelectedFoodId(e.target.value)}
                            required
                            disabled={!availableFoods.length}
                          >
                            <option value="">-- Choose Food Item --</option>
                            {availableFoods.map((item) => (
                              <option key={item.food_id} value={item.food_id}>
                                {item.food_name || `Dish #${item.food_id}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}

                    {/* Interactive Star Rating */}
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary d-block">
                        Rating ({rating} of 5 Stars)
                      </label>
                      <div className="d-flex gap-2 align-items-center">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            className="btn btn-link p-0 text-decoration-none"
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setRating(star)}
                            style={{ fontSize: '1.85rem', lineHeight: 1 }}
                          >
                            <i
                              className={`bi ${
                                (hoverRating || rating) >= star
                                  ? 'bi-star-fill text-warning'
                                  : 'bi-star text-muted'
                              }`}
                            ></i>
                          </button>
                        ))}
                        <span className="badge bg-warning bg-opacity-25 text-dark ms-2 rounded-pill px-2 py-1">
                          {rating === 5
                            ? 'Excellent 😍'
                            : rating === 4
                            ? 'Very Good 😊'
                            : rating === 3
                            ? 'Good 🙂'
                            : rating === 2
                            ? 'Fair 😐'
                            : 'Needs Improvement 😕'}
                        </span>
                      </div>
                    </div>

                    {/* Quick Review Tags */}
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary d-block mb-1">
                        Quick Feedback Tags (Click to add)
                      </label>
                      <div className="d-flex flex-wrap gap-1">
                        {QUICK_REVIEW_TAGS.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleAddTag(tag)}
                            className="btn btn-light border btn-sm rounded-pill px-2 py-1 text-secondary"
                            style={{ fontSize: '0.75rem' }}
                          >
                            + {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Review text */}
                    <div className="mb-4">
                      <label className="form-label small fw-semibold text-secondary">
                        Your Feedback / Comments (Optional)
                      </label>
                      <textarea
                        rows="3"
                        className="form-control rounded-3"
                        placeholder="Tell others what you loved about the taste, aroma and presentation..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                      ></textarea>
                    </div>

                    <div className="d-flex gap-2">
                      <button
                        type="submit"
                        className="btn btn-primary rounded-pill px-4 flex-grow-1"
                        disabled={submitting}
                      >
                        {submitting
                          ? 'Saving...'
                          : editingReview
                          ? 'Update Review'
                          : 'Submit Review'}
                      </button>
                      {editingReview && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-pill px-3"
                          onClick={cancelEdit}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: User Reviews List */}
            <div className="col-lg-7">
              <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold text-dark mb-0">My Submitted Reviews</h5>
                  <span className="badge bg-light text-dark rounded-pill px-3 py-1">
                    {reviews.length} {reviews.length === 1 ? 'Review' : 'Reviews'}
                  </span>
                </div>

                {reviews.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="bi bi-chat-heart text-secondary" style={{ fontSize: '2.5rem' }}></i>
                    <p className="mt-3 mb-0 small">You haven't written any reviews yet.</p>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="p-3 border rounded-3 bg-light bg-opacity-50">
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                          <div>
                            <h6 className="fw-bold text-dark mb-1">
                              {rev.food_name || `Dish #${rev.food_id}`}
                            </h6>
                            <div className="d-flex align-items-center gap-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <i
                                  key={s}
                                  className={`bi ${
                                    s <= rev.rating ? 'bi-star-fill text-warning' : 'bi-star text-muted'
                                  }`}
                                  style={{ fontSize: '0.85rem' }}
                                ></i>
                              ))}
                              <span className="text-muted small ms-2">
                                Order #{rev.order_id} • {new Date(rev.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          <div className="d-flex gap-1">
                            <button
                              onClick={() => handleEditClick(rev)}
                              className="btn btn-outline-secondary btn-sm border-0"
                              title="Edit Review"
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              onClick={() => setDeleteReviewId(rev.id)}
                              className="btn btn-outline-danger btn-sm border-0"
                              title="Delete Review"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </div>

                        {rev.comment && (
                          <p className="small text-secondary mb-0 bg-white p-2 rounded-2 border">
                            "{rev.comment}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        <ConfirmDialog
          show={!!deleteReviewId}
          title="Delete Review"
          message="Are you sure you want to delete this review? This action cannot be undone."
          confirmLabel="Delete Review"
          confirmVariant="danger"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteReviewId(null)}
        />
      </div>
    </div>
  );
}
