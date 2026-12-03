import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

// Reliable curated food fallback images mapped by keywords
const getDishImage = (food) => {
  if (food.image && food.image.trim() !== '') {
    return food.image;
  }
  const name = food.name.toLowerCase();
  if (name.includes('dosa')) {
    return 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&auto=format&fit=crop&q=80';
  }
  if (name.includes('idli') || name.includes('vada')) {
    return 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80';
  }
  if (name.includes('paneer') || name.includes('dal') || name.includes('gravy')) {
    return 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80';
  }
  if (name.includes('naan') || name.includes('roti') || name.includes('paratha')) {
    return 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600&auto=format&fit=crop&q=80';
  }
  if (name.includes('biryani') || name.includes('rice')) {
    return 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80';
  }
  if (name.includes('coffee') || name.includes('coco') || name.includes('shake') || name.includes('lassi')) {
    return 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=600&auto=format&fit=crop&q=80';
  }
  if (name.includes('jamun') || name.includes('sweet') || name.includes('dessert') || name.includes('rasmalai')) {
    return 'https://images.unsplash.com/photo-1589119908995-c6837fa14d48?w=600&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80';
};

const getFavoriteIds = () => {
  try {
    return JSON.parse(localStorage.getItem('surat_rasoi_favorites') || '[]');
  } catch {
    return [];
  }
};

const FoodCard = ({ food, onAdded, onFavoriteToggle }) => {
  const { addToCart, loading } = useCart();
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [isFav, setIsFav] = useState(() => getFavoriteIds().includes(food.id));

  const handleToggleFav = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const current = getFavoriteIds();
    const updated = current.includes(food.id)
      ? current.filter((id) => id !== food.id)
      : [...current, food.id];
    localStorage.setItem('surat_rasoi_favorites', JSON.stringify(updated));
    setIsFav(updated.includes(food.id));
    window.dispatchEvent(new Event('favorites:updated'));
    if (onFavoriteToggle) onFavoriteToggle(updated);
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/menu' } } });
      return;
    }

    if (role !== 'user') {
      alert('Only customers can add items to cart.');
      return;
    }

    try {
      setAdding(true);
      await addToCart(food.id, 1);
      setJustAdded(true);
      if (onAdded) onAdded(food);
      setTimeout(() => setJustAdded(false), 1800);
    } catch (err) {
      alert(err.friendlyMessage || 'Could not add item to cart.');
    } finally {
      setAdding(false);
    }
  };

  const imageUrl = getDishImage(food);

  return (
    <div className="card h-100 border-0 rounded-4 shadow-sm overflow-hidden food-card transition-all">
      <Link to={`/food/${food.id}`} className="text-decoration-none text-dark position-relative d-block">
        <div className="food-card-img-wrapper position-relative overflow-hidden" style={{ height: '210px' }}>
          <img
            src={imageUrl}
            alt={food.name}
            className="w-100 h-100 object-fit-cover food-img transition-transform"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80';
            }}
          />
          <div className="position-absolute top-0 start-0 m-3 d-flex gap-2 align-items-center">
            {food.category_name && (
              <span className="badge bg-white text-dark shadow-sm rounded-pill px-3 py-1 fw-semibold small">
                {food.category_name}
              </span>
            )}
            <span className="badge bg-success shadow-sm rounded-circle p-2 d-flex align-items-center justify-content-center" title="Pure Veg">
              <span className="bg-white rounded-circle" style={{ width: '6px', height: '6px' }} />
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleFav}
            title={isFav ? 'Remove from Favorites' : 'Add to Favorites'}
            className="btn btn-light rounded-circle shadow-sm position-absolute top-0 end-0 m-3 d-flex align-items-center justify-content-center border-0"
            style={{ width: '36px', height: '36px', zIndex: 2 }}
          >
            <i className={`bi ${isFav ? 'bi-heart-fill text-danger' : 'bi-heart text-secondary'} fs-6`} />
          </button>

          {!food.is_available && (
            <div className="position-absolute inset-0 bg-dark bg-opacity-75 d-flex align-items-center justify-content-center w-100 h-100 top-0 start-0">
              <span className="badge bg-danger rounded-pill px-3 py-2 fw-bold text-uppercase letter-spacing-1">
                Currently Unavailable
              </span>
            </div>
          )}
        </div>

        <div className="card-body p-4 d-flex flex-column">
          <h5 className="card-title fw-bold text-dark mb-1 text-truncate" title={food.name}>
            {food.name}
          </h5>
          <p className="card-text text-muted small line-clamp-2 mb-3 flex-grow-1" style={{ minHeight: '38px' }}>
            {food.description || 'Authentic traditional recipe prepared fresh with finest spices and ingredients.'}
          </p>

          <div className="d-flex align-items-center justify-content-between pt-2 border-top">
            <div>
              <span className="text-muted small d-block">Price</span>
              <span className="fs-5 fw-extrabold text-primary">₹{Number(food.price).toFixed(2)}</span>
            </div>

            {food.is_available ? (
              <button
                type="button"
                className={`btn rounded-pill px-3 py-2 fw-semibold d-flex align-items-center gap-1 ${
                  justAdded ? 'btn-success' : 'btn-primary'
                }`}
                onClick={handleAddToCart}
                disabled={adding || loading}
              >
                {adding ? (
                  <span className="spinner-border spinner-border-sm" role="status" />
                ) : justAdded ? (
                  <>
                    <i className="bi bi-check-lg" /> Added
                  </>
                ) : (
                  <>
                    <i className="bi bi-plus-lg" /> Add
                  </>
                )}
              </button>
            ) : (
              <button type="button" className="btn btn-secondary rounded-pill px-3 py-2 btn-sm" disabled>
                Sold Out
              </button>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
};

export default FoodCard;
