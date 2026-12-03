import React, { useState } from 'react';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'General Inquiry',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'General Inquiry',
        message: '',
      });
    }, 600);
  };

  const faqs = [
    {
      q: 'Which areas in Surat do you deliver to?',
      a: 'We deliver across all major Surat pin codes starting with 395 (including 395001, 395002, 395003, 395004, 395005, 395006, 395007, 395008, 395009, 395010) covering Athwa, Vesu, Adajan, Pal, Ring Road, Varachha, and surrounding neighborhoods.',
    },
    {
      q: 'Is all the food 100% Pure Vegetarian?',
      a: 'Yes, absolutely. Surat Rasoi operates an exclusively pure vegetarian kitchen adhering strictly to sattvic culinary practices and zero cross-contamination.',
    },
    {
      q: 'How does Cash on Delivery (COD) payment work?',
      a: 'When placing an order, select Cash on Delivery (COD). Our delivery partner will bring your thermal-sealed order along with the official printed invoice. You hand over the exact cash at the doorstep and receive instant confirmation.',
    },
    {
      q: 'How fresh is the food prepared?',
      a: 'Nothing is pre-cooked or stored in deep-freeze. Every single naan, dosa, and curry is fired fresh only after your order is confirmed by the kitchen.',
    },
    {
      q: 'Do you cater for family functions or bulk office orders in Surat?',
      a: 'Yes! We cater for birthdays, anniversaries, corporate lunches, and family gatherings across Surat. Reach out to us via the contact form or call our hotline directly.',
    },
  ];

  return (
    <div className="contact-page pb-5">
      {/* Header */}
      <section className="py-5 bg-white border-bottom">
        <div className="container py-3 text-center" style={{ maxWidth: '800px' }}>
          <span className="badge badge-gold rounded-pill px-3 py-2 text-uppercase mb-3 shadow-sm">
            <i className="bi bi-chat-dots-fill me-1"></i> We Are Here For You
          </span>
          <h1 className="display-4 fw-bold text-dark mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>
            Get in Touch with Surat Rasoi
          </h1>
          <p className="lead text-secondary mb-0">
            Have questions about your delivery, catering inquiries, or feedback on your dining experience? Our Surat kitchen team is just a message away.
          </p>
        </div>
      </section>

      {/* Main Contact Grid */}
      <section className="py-5">
        <div className="container">
          <div className="row g-5">
            {/* Left: Contact Info & Map */}
            <div className="col-lg-5">
              <h4 className="fw-bold text-dark mb-4">Direct Contact Details</h4>

              <div className="d-flex flex-column gap-3 mb-4">
                {/* Kitchen Address */}
                <div className="card border-0 rounded-4 p-3 bg-white shadow-sm d-flex flex-row align-items-center gap-3">
                  <div
                    className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: '50px', height: '50px', fontSize: '1.4rem' }}
                  >
                    <i className="bi bi-geo-alt-fill"></i>
                  </div>
                  <div>
                    <strong className="d-block text-dark">Central Kitchen</strong>
                    <span className="text-secondary small">
                      Opp. Textile Market, Ring Road, Surat - 395002, Gujarat
                    </span>
                  </div>
                </div>

                {/* Phone Hotline */}
                <div className="card border-0 rounded-4 p-3 bg-white shadow-sm d-flex flex-row align-items-center gap-3">
                  <div
                    className="rounded-circle bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: '50px', height: '50px', fontSize: '1.4rem' }}
                  >
                    <i className="bi bi-telephone-fill"></i>
                  </div>
                  <div>
                    <strong className="d-block text-dark">Customer Hotline</strong>
                    <a href="tel:9876500001" className="text-decoration-none text-secondary small">
                      +91 98765 00001 (10:00 AM – 11:00 PM)
                    </a>
                  </div>
                </div>

                {/* Email Support */}
                <div className="card border-0 rounded-4 p-3 bg-white shadow-sm d-flex flex-row align-items-center gap-3">
                  <div
                    className="rounded-circle bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: '50px', height: '50px', fontSize: '1.4rem' }}
                  >
                    <i className="bi bi-envelope-fill"></i>
                  </div>
                  <div>
                    <strong className="d-block text-dark">Official Email</strong>
                    <a href="mailto:support@suratrasoi.com" className="text-decoration-none text-secondary small">
                      support@suratrasoi.com
                    </a>
                  </div>
                </div>

                {/* WhatsApp Support */}
                <div className="card border-0 rounded-4 p-3 bg-white shadow-sm d-flex flex-row align-items-center gap-3">
                  <div
                    className="rounded-circle bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: '50px', height: '50px', fontSize: '1.4rem' }}
                  >
                    <i className="bi bi-whatsapp"></i>
                  </div>
                  <div>
                    <strong className="d-block text-dark">WhatsApp Quick Orders</strong>
                    <span className="text-secondary small">+91 98765 00002</span>
                  </div>
                </div>
              </div>

              {/* Service Territory Callout */}
              <div className="card border-0 rounded-4 p-4 hero-luxury text-white shadow-sm">
                <h6 className="fw-bold mb-2">
                  <i className="bi bi-bicycle me-2 text-warning"></i> Surat Delivery Fleet
                </h6>
                <p className="small text-light opacity-90 mb-3">
                  Automatic round-robin dispatch assigns available delivery partners the moment your food is ready. Hot thermal bags ensure your dosa stays crisp and curries arrive piping hot.
                </p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Surat+Gujarat"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-gold btn-sm rounded-pill px-3 align-self-start"
                >
                  <i className="bi bi-map me-1"></i> View Surat Coverage Map
                </a>
              </div>
            </div>

            {/* Right: Interactive Message Form */}
            <div className="col-lg-7">
              <div className="card border-0 rounded-4 p-4 p-md-5 bg-white shadow-sm">
                <h4 className="fw-bold text-dark mb-2">Send Us a Message</h4>
                <p className="text-secondary small mb-4">
                  Fill in your details below and our kitchen relations team will respond within a few hours.
                </p>

                {submitted && (
                  <div className="alert alert-success alert-dismissible fade show rounded-3 p-3 mb-4" role="alert">
                    <div className="d-flex align-items-center gap-2">
                      <i className="bi bi-check-circle-fill fs-4 text-success"></i>
                      <div>
                        <strong>Thank You! Your message has been received.</strong>
                        <div className="small">Our Surat kitchen support team will contact you shortly.</div>
                      </div>
                    </div>
                    <button type="button" className="btn-close" onClick={() => setSubmitted(false)}></button>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Your Name *</label>
                      <input
                        type="text"
                        className="form-control rounded-3"
                        placeholder="e.g. Priyanshi Patel"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Phone Number *</label>
                      <input
                        type="tel"
                        className="form-control rounded-3"
                        placeholder="e.g. 9876543210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Email Address *</label>
                      <input
                        type="email"
                        className="form-control rounded-3"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Inquiry Topic</label>
                      <select
                        className="form-select rounded-3"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      >
                        <option value="General Inquiry">General Question</option>
                        <option value="Order Tracking">Order & Delivery Assistance</option>
                        <option value="Bulk / Party Catering">Bulk / Party Catering (Surat)</option>
                        <option value="Feedback & Compliment">Food Feedback / Compliment</option>
                        <option value="Careers / Delivery Boy">Join as Delivery Partner</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold text-secondary">Your Message *</label>
                      <textarea
                        rows="4"
                        className="form-control rounded-3"
                        placeholder="Write your question, party requirements or comments here..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                      ></textarea>
                    </div>
                  </div>

                  <div className="mt-4 pt-2">
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-5 py-2 shadow-sm"
                      disabled={loading}
                    >
                      {loading ? (
                        <span>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Sending...
                        </span>
                      ) : (
                        <span>
                          <i className="bi bi-send-fill me-2"></i> Send Message
                        </span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section className="py-5 bg-white border-top" id="faq">
        <div className="container" style={{ maxWidth: '850px' }}>
          <div className="text-center mb-5">
            <span className="badge badge-gold rounded-pill px-3 py-1 text-uppercase mb-2">
              Got Questions?
            </span>
            <h2 className="display-6 fw-bold text-dark">Frequently Asked Questions</h2>
            <p className="text-secondary small">Everything you need to know about ordering food from Surat Rasoi.</p>
          </div>

          <div className="accordion accordion-royal shadow-sm rounded-4 overflow-hidden" id="faqAccordion">
            {faqs.map((f, idx) => (
              <div key={idx} className="accordion-item border-0 border-bottom">
                <h2 className="accordion-header" id={`heading${idx}`}>
                  <button
                    className={`accordion-button fw-semibold py-3 px-4 ${idx !== 0 ? 'collapsed' : ''}`}
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target={`#collapse${idx}`}
                    aria-expanded={idx === 0 ? 'true' : 'false'}
                    aria-controls={`collapse${idx}`}
                  >
                    <i className="bi bi-question-circle me-2 text-primary"></i> {f.q}
                  </button>
                </h2>
                <div
                  id={`collapse${idx}`}
                  className={`accordion-collapse collapse ${idx === 0 ? 'show' : ''}`}
                  aria-labelledby={`heading${idx}`}
                  data-bs-parent="#faqAccordion"
                >
                  <div className="accordion-body px-4 pb-4 pt-2 text-secondary small">
                    {f.a}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
