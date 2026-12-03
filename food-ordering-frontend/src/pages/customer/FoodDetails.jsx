import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { foodService } from '../../services/foodService';
import { reviewService } from '../../services/reviewService';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

const FoodDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, loading: cartLoading } = useCart();
  const { isAuthenticated, role } = useAuth();

  const [food, setFood] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const [foodData, reviewsData] = await Promise.all([
          foodService.getFoodById(id),
          reviewService.getFoodReviews(id),
        ]);
        setFood(foodData);
        setReviews(reviewsData || []);
      } catch (err) {
        setError(err.friendlyMessage || 'Failed to load dish details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/food/${id}` } } });
      return;
    }

    if (role !== 'user') {
      alert('Only customers can place food orders in the cart.');
      return;
    }

    try {
      setAdding(true);
      await addToCart(food.id, quantity);
      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 2000);
    } catch (err) {
      alert(err.friendlyMessage || 'Failed to add item to cart.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <Loading fullPage text="Loading dish details..." />;
  if (error || !food) return <div className="container py-5"><ErrorMessage message={error || 'Food item not found.'} /></div>;

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="food-details-page py-4">
      <div className="container">
        {/* Breadcrumb */}
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb small">
            <li className="breadcrumb-item"><Link to="/" className="text-muted text-decoration-none">Home</Link></li>
            <li className="breadcrumb-item"><Link to="/menu" className="text-muted text-decoration-none">Menu</Link></li>
            <li className="breadcrumb-item active text-dark fw-semibold" aria-current="page">{food.name}</li>
          </ol>
        </nav>

        {/* Main Details Card */}
        <div className="card border-0 rounded-4 shadow-sm p-4 p-md-5 bg-white mb-5">
          <div className="row g-4 align-items-center">
            {/* Image Column */}
            <div className="col-12 col-md-6">
              <div className="position-relative rounded-4 overflow-hidden shadow-sm" style={{ height: '380px' }}>
                <img
                  src={
                    food.image ||
                    'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={food.name}
                  className="w-100 h-100 object-fit-cover"
                />
                <div className="position-absolute top-0 start-0 m-3 d-flex gap-2">
                  <span className="badge bg-white text-dark shadow-sm rounded-pill px-3 py-2 fw-semibold">
                    {food.category_name || 'Traditional Recipe'}
                  </span>
                  <span className="badge bg-success shadow-sm rounded-pill px-3 py-2 fw-semibold">
                    Pure Veg
                  </span>
                </div>
              </div>
            </div>

            {/* Content Column */}
            <div className="col-12 col-md-6 ps-md-4">
              <h1 className="fw-bold brand-title mb-2 display-6">{food.name}</h1>

              {/* Rating Summary */}
              <div className="d-flex align-items-center gap-2 mb-3">
                {averageRating ? (
                  <>
                    <div className="badge bg-warning text-dark rounded-pill px-3 py-1 fs-6 d-inline-flex align-items-center">
                      <i className="bi bi-star-fill text-dark me-1" /> {averageRating}
                    </div>
                    <span className="text-muted small">({reviews.length} customer reviews)</span>
                  </>
                ) : (
                  <span className="text-muted small">New on menu &bull; Be the first to review</span>
                )}
              </div>

              {/* Price & Availability */}
              <div className="d-flex align-items-center gap-3 mb-4">
                <span className="display-6 fw-extrabold text-primary">₹{Number(food.price).toFixed(2)}</span>
                {food.is_available ? (
                  <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-2 border border-success border-opacity-25">
                    <i className="bi bi-check-circle me-1" /> Available in Kitchen
                  </span>
                ) : (
                  <span className="badge bg-danger bg-opacity-10 text-danger rounded-pill px-3 py-2 border border-danger border-opacity-25">
                    Currently Unavailable
                  </span>
                )}
              </div>

              <p className="text-muted leading-relaxed mb-4">
                {food.description || 'Prepared fresh by our chefs using authentic aromatic spices, pure ghee, and traditional slow-cooking techniques.'}
              </p>

              {/* Quantity Picker & Add to Cart */}
              {food.is_available ? (
                <div className="d-flex flex-wrap align-items-center gap-3 pt-3 border-top">
                  <div className="input-group" style={{ width: '130px' }}>
                    <button
                      type="button"
                      className="btn btn-outline-secondary rounded-start-pill px-3"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                    >
                      -
                    </button>
                    <span className="input-group-text bg-white text-center fw-bold flex-grow-1 justify-content-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-secondary rounded-end-pill px-3"
                      onClick={() => setQuantity((q) => q + 1)}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`btn rounded-pill px-4 py-3 fw-bold flex-grow-1 shadow-sm ${
                      addedSuccess ? 'btn-success' : 'btn-primary'
                    }`}
                    onClick={handleAddToCart}
                    disabled={adding || cartLoading}
                  >
                    {adding ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                        Adding to Cart...
                      </>
                    ) : addedSuccess ? (
                      <>
                        <i className="bi bi-check-circle-fill me-2" /> Added {quantity} to Cart!
                      </>
                    ) : (
                      <>
                        <i className="bi bi-bag-plus-fill me-2" /> Add to Cart &bull; ₹{(Number(food.price) * quantity).toFixed(2)}
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="alert alert-secondary rounded-4 p-3 small mb-0">
                  This dish is sold out for today. Please explore our other hot delicacies.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div className="card border-0 rounded-4 shadow-sm p-4 p-md-5 bg-white">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h3 className="fw-bold brand-title mb-1">Customer Reviews</h3>
              <p className="text-muted small mb-0">Genuine feedback from customers who ordered this dish</p>
            </div>
            {averageRating && (
              <div className="text-end">
                <span className="display-6 fw-extrabold text-warning">{averageRating}</span>
                <span className="text-muted small"> / 5.0</span>
              </div>
            )}
          </div>

          {reviews.length > 0 ? (
            <div className="row g-3">
              {reviews.map((rev) => (
                <div key={rev.id} className="col-12 col-md-6">
                  <div className="card border-0 bg-light rounded-4 p-3 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold text-dark">{rev.user_name || 'Verified Customer'}</span>
                      <div className="text-warning">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <i
                            key={idx}
                            className={`bi ${idx < rev.rating ? 'bi-star-fill' : 'bi-star'} small me-1`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-muted small mb-1">{rev.comment || 'Great taste and fast delivery!'}</p>
                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 bg-light rounded-4">
              <i className="bi bi-chat-heart fs-2 text-muted" />
              <p className="text-muted small mt-2 mb-0">
                No reviews yet for this dish. Order and be the first to share your rating!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodDetails;
