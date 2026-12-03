import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { foodService } from '../../services/foodService';
import FoodCard from '../../components/FoodCard';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [popularFoods, setPopularFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        const [cats, foodsResp] = await Promise.all([
          foodService.getCategories(),
          foodService.getFoods({ size: 8, is_available: true }),
        ]);
        setCategories(cats || []);
        setPopularFoods(foodsResp?.items || (Array.isArray(foodsResp) ? foodsResp : []));
      } catch (err) {
        setError(err.friendlyMessage || 'Failed to load restaurant menu.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const highlights = [
    {
      icon: 'bi-bicycle',
      title: 'Fast Surat Delivery',
      desc: 'Automatic dispatch to our delivery fleet across 395xxx postal codes.',
      color: 'text-primary',
      bg: 'bg-primary bg-opacity-10',
    },
    {
      icon: 'bi-patch-check-fill',
      title: '100% Pure Veg',
      desc: 'Authentic Sattvic vegetarian kitchen with purest Shuddh Ghee.',
      color: 'text-success',
      bg: 'bg-success bg-opacity-10',
    },
    {
      icon: 'bi-fire',
      title: 'Fresh to Order',
      desc: 'Handcrafted naans, dosas, and rich gravies fired fresh only upon order.',
      color: 'text-warning',
      bg: 'bg-warning bg-opacity-10',
    },
    {
      icon: 'bi-cash-coin',
      title: 'Cash on Delivery',
      desc: 'Pay comfortably in exact cash at your doorstep upon handoff.',
      color: 'text-primary',
      bg: 'bg-primary bg-opacity-10',
    },
  ];

  const testimonials = [
    {
      name: 'Rohan Mehta',
      area: 'Vesu, Surat',
      rating: 5,
      comment: 'The Mysore Masala Dosa arrived steaming hot and crispy! Truly authentic South Indian flavours right here in Surat.',
    },
    {
      name: 'Pooja Jariwala',
      area: 'Adajan, Surat',
      rating: 5,
      comment: 'Their Paneer Butter Masala with Garlic Naan is the best in the city. Packaging in hot-bags is top notch!',
    },
    {
      name: 'Dr. Harsh Shah',
      area: 'Athwa Lines, Surat',
      rating: 5,
      comment: '100% pure veg and exceptionally hygienic. Ordering is so smooth and delivery was right on time.',
    },
  ];

  return (
    <div className="home-page pb-5">
      {/* Spectacular Luxury Hero Section */}
      <section className="container my-4">
        <div className="hero-luxury p-4 p-md-5 rounded-4 shadow-lg position-relative">
          <div className="row align-items-center g-4">
            <div className="col-lg-7 text-center text-lg-start">
              <span className="badge badge-gold rounded-pill px-3 py-2 text-uppercase mb-3 shadow-sm d-inline-flex align-items-center gap-1">
                <i className="bi bi-geo-alt-fill text-danger"></i> Handcrafted in Surat, Gujarat
              </span>

              <h1 className="display-4 fw-bold text-white mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>
                Authentic Heritage Flavours, Crafted for Royalty
              </h1>

              <p className="lead text-light opacity-90 mb-4" style={{ maxWidth: '580px' }}>
                Experience slow-cooked culinary traditions from Gujarat, South India, and royal North Indian tandoors. Freshly prepared to order and delivered hot across Surat.
              </p>

              <div className="d-flex flex-wrap gap-3 justify-content-center justify-content-lg-start">
                <Link to="/menu" className="btn btn-primary rounded-pill px-4 py-3 fw-bold fs-6 shadow-sm">
                  <i className="bi bi-egg-fried me-2"></i> Explore Royal Menu
                </Link>
                <Link to="/about" className="btn btn-outline-light rounded-pill px-4 py-3 fw-semibold fs-6">
                  Our Culinary Story
                </Link>
              </div>

              {/* Floating Features Bar */}
              <div className="d-flex flex-wrap gap-4 mt-4 pt-3 border-top border-secondary border-opacity-50 justify-content-center justify-content-lg-start text-white small">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-check-circle-fill text-warning"></i>
                  <span>100% Pure Vegetarian</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-check-circle-fill text-warning"></i>
                  <span>Surat Pincodes (395xxx)</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-check-circle-fill text-warning"></i>
                  <span>Cash on Delivery</span>
                </div>
              </div>
            </div>

            {/* Hero Image Showcase with floating badge */}
            <div className="col-lg-5 text-center position-relative">
              <div className="position-relative d-inline-block">
                <img
                  src="https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80"
                  alt="Surat Rasoi Royal Indian Feast"
                  className="img-fluid rounded-4 shadow-lg object-fit-cover animate-float"
                  style={{ maxHeight: '380px', width: '100%' }}
                />
                <div
                  className="position-absolute bottom-0 start-0 m-3 p-3 rounded-4 glass-card shadow-lg d-none d-sm-flex align-items-center gap-3 text-start"
                  style={{ maxWidth: '240px' }}
                >
                  <div className="badge badge-gold p-2 rounded-circle fs-5">
                    <i className="bi bi-fire"></i>
                  </div>
                  <div>
                    <strong className="d-block text-dark small">Tandoor & Handi</strong>
                    <span className="text-muted" style={{ fontSize: '0.75rem' }}>Cooked in Shuddh Ghee</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Feature Highlights */}
      <section className="container my-5">
        <div className="row g-3">
          {highlights.map((h, idx) => (
            <div key={idx} className="col-12 col-sm-6 col-lg-3">
              <div className="card border-0 rounded-4 p-4 h-100 bg-white shadow-sm hover-lift text-center">
                <div
                  className={`rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3 ${h.bg} ${h.color}`}
                  style={{ width: '56px', height: '56px', fontSize: '1.5rem' }}
                >
                  <i className={`bi ${h.icon}`}></i>
                </div>
                <h6 className="fw-bold text-dark mb-1">{h.title}</h6>
                <p className="text-secondary small mb-0">{h.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery Speed & WhatsApp Bill Section */}
      <section className="container my-5">
        <div className="card border-0 rounded-4 shadow-sm bg-white p-4 p-md-5">
          <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
            <div>
              <span className="badge badge-gold rounded-pill px-3 py-1 text-uppercase mb-1">
                <i className="bi bi-stopwatch me-1" /> Surat Speed Guarantee
              </span>
              <h2 className="display-6 fw-bold text-dark mb-0">Choose Your Delivery Speed</h2>
              <p className="text-muted small mb-0 mt-1">
                Every order comes with instant WhatsApp Bill & Live Order Confirmation on your mobile number
              </p>
            </div>
            <Link to="/menu" className="btn btn-primary rounded-pill px-4 shadow-sm">
              Order Now <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>

          <div className="row g-4">
            <div className="col-12 col-md-4">
              <div className="card h-100 border rounded-4 p-4 bg-light hover-lift">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="badge bg-danger text-white rounded-pill px-3 py-2">
                    <i className="bi bi-lightning-charge-fill me-1" /> Superfast Express
                  </span>
                  <span className="fw-bold text-dark fs-5">15–20 Mins</span>
                </div>
                <h5 className="fw-bold text-dark mb-2">Priority Kitchen & Direct Rider</h5>
                <p className="text-secondary small mb-0">
                  Ideal when you are hungry right now! Your dish jumps to the front of the tandoor queue and a dedicated rider dispatches immediately.
                </p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="card h-100 border border-primary rounded-4 p-4 bg-white shadow-sm hover-lift">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="badge bg-primary text-white rounded-pill px-3 py-2">
                    <i className="bi bi-fire me-1" /> Standard Hot Delivery
                  </span>
                  <span className="fw-bold text-primary fs-5">30–35 Mins</span>
                </div>
                <h5 className="fw-bold text-dark mb-2">Steaming Hot in Thermal Bags</h5>
                <p className="text-secondary small mb-0">
                  Our most popular option across Vesu, Adajan, Athwa, and Ring Road. Freshly cooked to order and sealed in insulated hot-bags.
                </p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="card h-100 border rounded-4 p-4 bg-light hover-lift">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="badge bg-success text-white rounded-pill px-3 py-2">
                    <i className="bi bi-whatsapp me-1" /> Eco Slot + WhatsApp Bill
                  </span>
                  <span className="fw-bold text-success fs-5">45–50 Mins</span>
                </div>
                <h5 className="fw-bold text-dark mb-2">Eco Route & Instant WhatsApp Receipt</h5>
                <p className="text-secondary small mb-0">
                  Grouped eco-friendly delivery in Surat with itemized digital bill and live order confirmation sent straight to your WhatsApp number.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Bar */}
      {categories.length > 0 && (
        <section className="container my-5">
          <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
            <div>
              <span className="badge badge-gold rounded-pill px-3 py-1 text-uppercase mb-1">
                Culinary Sections
              </span>
              <h2 className="display-6 fw-bold text-dark mb-0">Explore by Category</h2>
            </div>
            <Link to="/menu" className="btn btn-outline-primary btn-sm rounded-pill px-3">
              View All <i className="bi bi-arrow-right ms-1"></i>
            </Link>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <Link to="/menu" className="category-pill active">
              <i className="bi bi-grid-fill"></i> All Categories
            </Link>
            {categories.map((c) => (
              <Link key={c.id} to={`/menu?category_id=${c.id}`} className="category-pill">
                <i className="bi bi-egg-fried"></i> {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Popular Royal Foods (Live From Backend) */}
      <section className="container my-5">
        <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
          <div>
            <span className="badge bg-light text-primary border rounded-pill px-3 py-1 fw-bold text-uppercase mb-1">
              Fresh from Kitchen
            </span>
            <h2 className="display-6 fw-bold text-dark mb-0">Royal Indian Specials</h2>
          </div>
          <Link to="/menu" className="btn btn-primary rounded-pill px-4 shadow-sm">
            View Full Menu ({popularFoods.length}+ items)
          </Link>
        </div>

        <ErrorMessage message={error} onClose={() => setError('')} />

        {loading ? (
          <Loading message="Fetching freshly cooked dishes..." />
        ) : popularFoods.length === 0 ? (
          <div className="card text-center p-5 border-0 shadow-sm rounded-4 bg-white">
            <i className="bi bi-egg-fried fs-1 text-muted mb-2"></i>
            <h5 className="fw-bold">Menu is currently updating</h5>
            <p className="text-muted small">Please check back in a few moments.</p>
          </div>
        ) : (
          <div className="row g-4">
            {popularFoods.map((food) => (
              <div key={food.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                <FoodCard food={food} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Heritage Story Teaser */}
      <section className="container my-5">
        <div className="card border-0 rounded-4 overflow-hidden shadow-sm bg-white p-4 p-md-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <span className="badge badge-gold rounded-pill px-3 py-1 text-uppercase mb-2">
                Tradition & Purity
              </span>
              <h2 className="display-6 fw-bold text-dark mb-3">
                The Heritage of Surat Rasoi
              </h2>
              <p className="text-secondary mb-3">
                For generations, the people of Surat have celebrated culinary excellence. We continue this cherished heritage by cooking each meal in traditional slow-fire vessels using stone-ground spices and organic dairy.
              </p>
              <div className="d-flex gap-3">
                <Link to="/about" className="btn btn-outline-primary rounded-pill px-4">
                  Read Our Full Story <i className="bi bi-arrow-right ms-1"></i>
                </Link>
                <Link to="/contact" className="btn btn-light rounded-pill px-4 border">
                  Contact Kitchen
                </Link>
              </div>
            </div>

            <div className="col-lg-6">
              <img
                src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80"
                alt="Heritage Indian Cooking"
                className="img-fluid rounded-4 shadow object-fit-cover w-100"
                style={{ maxHeight: '300px' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container my-5">
        <div className="text-center mb-4">
          <span className="badge badge-gold rounded-pill px-3 py-1 text-uppercase mb-1">
            Happy Foodies
          </span>
          <h2 className="display-6 fw-bold text-dark">Loved Across Surat</h2>
        </div>

        <div className="row g-4">
          {testimonials.map((t, idx) => (
            <div key={idx} className="col-12 col-md-4">
              <div className="card border-0 rounded-4 p-4 h-100 bg-white shadow-sm hover-lift">
                <div className="d-flex text-warning gap-1 mb-3">
                  {[...Array(t.rating)].map((_, i) => (
                    <i key={i} className="bi bi-star-fill small"></i>
                  ))}
                </div>
                <p className="text-secondary small mb-3 italic">"{t.comment}"</p>
                <div className="d-flex align-items-center gap-2 mt-auto pt-2 border-top">
                  <div
                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
                    style={{ width: '36px', height: '36px' }}
                  >
                    {t.name[0]}
                  </div>
                  <div>
                    <strong className="d-block text-dark small">{t.name}</strong>
                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>{t.area}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
