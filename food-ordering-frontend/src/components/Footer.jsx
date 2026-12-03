import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 4000);
    }
  };

  return (
    <footer className="footer bg-white border-top mt-auto pt-5 pb-4">
      <div className="container">
        <div className="row g-4 mb-5">
          {/* Brand Info */}
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center text-white"
                style={{
                  width: '38px',
                  height: '38px',
                  background: 'linear-gradient(135deg, #d84315 0%, #f59e0b 100%)',
                }}
              >
                <i className="bi bi-egg-fried fs-5"></i>
              </div>
              <span className="fw-bold fs-4 text-dark" style={{ fontFamily: 'Playfair Display, serif' }}>
                Surat Rasoi
              </span>
            </div>
            <p className="text-secondary small mb-3">
              Surat's premier royal Indian culinary house. Handcrafting authentic Gujarati delicacies, fragrant biryanis, fresh tandoor naans, and rich gravies delivered hot to your doorstep.
            </p>
            <div className="d-flex align-items-center gap-2">
              <span className="badge badge-surat rounded-pill px-3 py-2">
                <i className="bi bi-geo-alt-fill me-1"></i> Surat Territory (395xxx)
              </span>
              <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-2">
                <i className="bi bi-check-circle-fill me-1"></i> 100% Pure Veg
              </span>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="col-lg-2 col-md-6 col-6">
            <h6 className="fw-bold text-dark mb-3 text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '1px' }}>
              Explore Menu
            </h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li><Link to="/menu" className="text-decoration-none text-secondary hover-primary">Full Menu</Link></li>
              <li><Link to="/menu?category_id=1" className="text-decoration-none text-secondary hover-primary">South Indian</Link></li>
              <li><Link to="/menu?category_id=2" className="text-decoration-none text-secondary hover-primary">North Indian Curries</Link></li>
              <li><Link to="/menu?category_id=3" className="text-decoration-none text-secondary hover-primary">Surati Beverages</Link></li>
              <li><Link to="/menu?category_id=4" className="text-decoration-none text-secondary hover-primary">Royal Desserts</Link></li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="col-lg-2 col-md-6 col-6">
            <h6 className="fw-bold text-dark mb-3 text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '1px' }}>
              Company
            </h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              <li><Link to="/about" className="text-decoration-none text-secondary hover-primary">About Us</Link></li>
              <li><Link to="/contact" className="text-decoration-none text-secondary hover-primary">Contact Us</Link></li>
              <li><Link to="/orders" className="text-decoration-none text-secondary hover-primary">Track Order</Link></li>
              <li><Link to="/contact#faq" className="text-decoration-none text-secondary hover-primary">Customer FAQs</Link></li>
            </ul>
          </div>

          {/* Kitchen Hours & Newsletter */}
          <div className="col-lg-4 col-md-6">
            <h6 className="fw-bold text-dark mb-3 text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '1px' }}>
              Kitchen Dispatch Hours
            </h6>
            <div className="p-3 rounded-3 bg-light mb-3 small text-secondary">
              <div className="d-flex justify-content-between mb-1">
                <span>Monday – Sunday:</span>
                <strong className="text-dark">10:00 AM – 11:00 PM</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>Service Scope:</span>
                <span className="text-success fw-medium">All Surat Pincodes</span>
              </div>
            </div>

            <h6 className="fw-bold text-dark mb-2 small text-uppercase">Surat Rasoi Foodie Club</h6>
            {subscribed ? (
              <div className="alert alert-success py-2 px-3 small rounded-pill mb-0">
                <i className="bi bi-patch-check-fill me-1"></i> Thank you for subscribing to daily specials!
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="input-group">
                <input
                  type="email"
                  className="form-control form-control-sm rounded-start-pill border-end-0 px-3"
                  placeholder="Enter your email address..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm rounded-end-pill px-3">
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-4 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small text-secondary">
          <div>
            © {new Date().getFullYear()} <strong>Surat Rasoi</strong>. All rights reserved. Handcrafted with passion in Surat, Gujarat.
          </div>
          <div className="d-flex gap-3">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="text-secondary hover-primary fs-6">
              <i className="bi bi-facebook"></i>
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="text-secondary hover-primary fs-6">
              <i className="bi bi-instagram"></i>
            </a>
            <a href="https://twitter.com" target="_blank" rel="noreferrer" className="text-secondary hover-primary fs-6">
              <i className="bi bi-twitter-x"></i>
            </a>
            <a href="tel:9876500001" className="text-secondary hover-primary fs-6" title="Call Kitchen Helpline">
              <i className="bi bi-telephone-fill"></i>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
