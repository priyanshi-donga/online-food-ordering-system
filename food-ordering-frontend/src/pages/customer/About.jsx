import React from 'react';
import { Link } from 'react-router-dom';

export default function About() {
  const values = [
    {
      icon: 'bi-gem',
      title: '100% Pure Veg & Sattvic Kitchen',
      desc: 'Dedicated pure vegetarian prep facility adhering to the highest tenets of cleanliness, purity, and authenticity.',
      color: 'text-success',
      bg: 'bg-success bg-opacity-10',
    },
    {
      icon: 'bi-fire',
      title: 'Slow Fire Heritage Cooking',
      desc: 'Our gravies simmer for hours in traditional heavy-bottom vessels to extract full aromatic depth without artificial additives.',
      color: 'text-primary',
      bg: 'bg-primary bg-opacity-10',
    },
    {
      icon: 'bi-shield-check',
      title: 'Hand-Ground Spices',
      desc: 'Whole coriander seeds, cumin, dried Kashmiri chillies, and cinnamon pods roasted and stone-ground daily in-house.',
      color: 'text-warning',
      bg: 'bg-warning bg-opacity-10',
    },
    {
      icon: 'bi-bicycle',
      title: 'Thermal Hot Dispatch (Surat)',
      desc: 'Automated instant dispatch to dedicated delivery fleet in thermal sealed hot-bags across all Surat 395xxx pincodes.',
      color: 'text-info',
      bg: 'bg-info bg-opacity-10',
    },
  ];

  const milestones = [
    { num: '10,000+', label: 'Delighted Foodies', icon: 'bi-people-fill' },
    { num: '45+', label: 'Signature Dishes', icon: 'bi-egg-fried' },
    { num: '15 Mins', label: 'Avg Kitchen Preparation', icon: 'bi-stopwatch-fill' },
    { num: '4.9 ★', label: 'Customer Satisfaction', icon: 'bi-star-fill' },
  ];

  return (
    <div className="about-page pb-5">
      {/* Hero Header */}
      <section className="py-5 bg-white border-bottom position-relative overflow-hidden">
        <div className="container py-4 text-center" style={{ maxWidth: '850px' }}>
          <span className="badge badge-gold rounded-pill px-3 py-2 text-uppercase mb-3 shadow-sm">
            <i className="bi bi-award-fill me-1"></i> Our Story & Heritage
          </span>
          <h1 className="display-4 fw-bold text-dark mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>
            A Royal Culinary Legacy Born in the Heart of Surat
          </h1>
          <p className="lead text-secondary mb-4">
            At Surat Rasoi, food is not merely sustenance — it is an art of slow-cooked patience, ancient royal spice secrets, and heartfelt hospitality dedicated to every food lover in Surat, Gujarat.
          </p>
          <div className="d-flex justify-content-center gap-3">
            <Link to="/menu" className="btn btn-primary rounded-pill px-4 py-2 shadow-sm">
              <i className="bi bi-egg-fried me-2"></i> Explore Our Royal Menu
            </Link>
            <Link to="/contact" className="btn btn-outline-secondary rounded-pill px-4 py-2">
              <i className="bi bi-envelope me-2"></i> Get In Touch
            </Link>
          </div>
        </div>
      </section>

      {/* Story & Philosophy Section */}
      <section className="py-5">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="position-relative">
                <img
                  src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80"
                  alt="Surat Rasoi Royal Kitchen"
                  className="img-fluid rounded-4 shadow-lg object-fit-cover w-100"
                  style={{ maxHeight: '420px' }}
                />
                <div
                  className="position-absolute bottom-0 start-0 m-4 p-3 rounded-4 glass-card shadow-lg d-none d-sm-flex align-items-center gap-3"
                  style={{ maxWidth: '300px' }}
                >
                  <div className="badge bg-primary text-white p-3 rounded-circle fs-4">
                    <i className="bi bi-heart-fill"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-0 text-dark">Crafted with Soul</h6>
                    <small className="text-muted">Pure Ghee & Authentic Spices</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <span className="badge bg-light text-primary border rounded-pill px-3 py-1 fw-bold text-uppercase mb-2">
                The Heritage
              </span>
              <h2 className="display-6 fw-bold text-dark mb-3">
                Preserving Authentic Flavours for Surat Connoisseurs
              </h2>
              <p className="text-secondary mb-3">
                Surat has always been celebrated for its passionate culinary culture. <em>"Surat nu Jaman"</em> is not just a saying — it is a standard of gastronomic excellence that we revere every single day.
              </p>
              <p className="text-secondary mb-4">
                From our melt-in-mouth Mysore Masala Dosa roasted with pure butter, to our velvety Paneer Butter Masala simmered with hand-churned cream, every recipe is time-tested. We refuse artificial colorings, preservatives, or chemical thickeners.
              </p>

              <div className="d-flex align-items-center gap-3 pt-2">
                <div className="border-start border-4 border-primary ps-3">
                  <div className="fw-bold text-dark fs-5">Chef Govindbhai & Master Culinary Team</div>
                  <div className="small text-muted">Over 25 years of master culinary craftsmanship in Gujarat</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars Grid */}
      <section className="py-5 bg-white border-top border-bottom">
        <div className="container">
          <div className="text-center mb-5" style={{ maxWidth: '650px', margin: '0 auto' }}>
            <span className="badge badge-gold rounded-pill px-3 py-1 text-uppercase mb-2">
              Our 4 Pillars
            </span>
            <h2 className="display-6 fw-bold text-dark">What Sets Surat Rasoi Apart</h2>
            <p className="text-secondary">
              A commitment to uncompromised quality, pristine cleanliness, and prompt doorstep delivery.
            </p>
          </div>

          <div className="row g-4">
            {values.map((val, idx) => (
              <div key={idx} className="col-md-6 col-lg-3">
                <div className="card border-0 rounded-4 p-4 h-100 bg-light bg-opacity-50 hover-lift text-center">
                  <div
                    className={`rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3 ${val.bg} ${val.color}`}
                    style={{ width: '60px', height: '60px', fontSize: '1.6rem' }}
                  >
                    <i className={`bi ${val.icon}`}></i>
                  </div>
                  <h5 className="fw-bold text-dark mb-2">{val.title}</h5>
                  <p className="text-secondary small mb-0">{val.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Milestones Stats */}
      <section className="py-5">
        <div className="container">
          <div className="row g-4">
            {milestones.map((m, idx) => (
              <div key={idx} className="col-6 col-lg-3">
                <div className="card border-0 rounded-4 p-4 text-center bg-white shadow-sm h-100 hover-lift">
                  <div className="text-primary mb-2" style={{ fontSize: '1.75rem' }}>
                    <i className={`bi ${m.icon}`}></i>
                  </div>
                  <div className="display-6 fw-bold text-dark mb-1">{m.num}</div>
                  <div className="text-muted small fw-semibold">{m.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Box */}
      <section className="container mt-4">
        <div className="hero-luxury p-5 text-center rounded-4 shadow-lg">
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <span className="badge badge-gold rounded-pill px-3 py-2 text-uppercase mb-3">
              Taste the Royalty
            </span>
            <h2 className="display-6 fw-bold text-white mb-3">
              Experience the True Flavour of Surat
            </h2>
            <p className="text-light opacity-90 mb-4">
              Explore our fresh, made-to-order dishes. We deliver fast, piping hot, and with Cash on Delivery right to your door.
            </p>
            <Link to="/menu" className="btn btn-gold btn-lg rounded-pill px-5 shadow-lg">
              Order Royal Food Now <i className="bi bi-arrow-right ms-2"></i>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
