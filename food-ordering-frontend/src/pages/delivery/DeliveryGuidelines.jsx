import { useState, useEffect } from 'react';
import { deliveryService } from '../../services/deliveryService';
import DeliveryNav from '../../components/DeliveryNav';

export default function DeliveryGuidelines() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    deliveryService.getProfile().then(setProfile).catch(() => {});
  }, []);

  return (
    <div className="delivery-guidelines-page bg-light min-vh-100 pb-5">
      <DeliveryNav isAvailable={profile?.is_available} />

      <div className="container" style={{ maxWidth: '960px' }}>
        {/* Header Title */}
        <div className="mb-4">
          <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
            Rider Safety & Service Guidelines
          </h1>
          <p className="text-muted small mb-0">
            Standard operating procedures, hygiene standards, and emergency protocols for Surat Rasoi riders
          </p>
        </div>

        <div className="row g-4">
          {/* Emergency Hotlines Card */}
          <div className="col-12">
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4 border-start border-4 border-danger">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-telephone-outbound-fill text-danger me-2"></i>
                Surat Territory Emergency Contacts
              </h5>
              <div className="row g-3">
                <div className="col-md-4">
                  <div className="p-3 bg-light rounded-3">
                    <div className="small text-muted fw-semibold">Kitchen Dispatch Manager</div>
                    <div className="fw-bold text-dark mt-1">+91 98765 00001</div>
                    <div className="small text-muted">Ring Road Kitchen Counter</div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="p-3 bg-light rounded-3">
                    <div className="small text-muted fw-semibold">Delivery Fleet Coordinator</div>
                    <div className="fw-bold text-dark mt-1">+91 98765 00002</div>
                    <div className="small text-muted">Dispatch & Route Support</div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="p-3 bg-light rounded-3">
                    <div className="small text-muted fw-semibold">Surat Police & Medical Help</div>
                    <div className="fw-bold text-danger mt-1">112 / 108 (Toll Free)</div>
                    <div className="small text-muted">Traffic & Emergency Response</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Standard Operating Procedures */}
          <div className="col-md-6">
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-shield-check text-success me-2"></i>
                Food Handling & Hygiene Standards
              </h5>
              <ul className="list-unstyled d-flex flex-column gap-3 mb-0 small text-secondary">
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <div>
                    <strong className="text-dark">Thermal Hot-Bag Isolation:</strong> Always keep food boxes zipped inside the insulated thermal bag to retain heat and aroma until doorstep arrival.
                  </div>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <div>
                    <strong className="text-dark">Pure Vegetarian Segregation:</strong> All dishes from Surat Rasoi are 100% pure veg. Never carry non-vegetarian food or tobacco in the delivery bag.
                  </div>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <div>
                    <strong className="text-dark">Spill Prevention:</strong> Keep gravies, dals, and chutneys placed upright with separator partitions during bike transit.
                  </div>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <div>
                    <strong className="text-dark">Cleanliness:</strong> Sanitize delivery bag interior before starting each shift.
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Cash Handling & Doorstep Protocols */}
          <div className="col-md-6">
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-cash-stack text-warning me-2"></i>
                Cash-on-Delivery (COD) & Doorstep Etiquette
              </h5>
              <ul className="list-unstyled d-flex flex-column gap-3 mb-0 small text-secondary">
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-warning mt-1"></i>
                  <div>
                    <strong className="text-dark">Carry Float Cash:</strong> Keep small currency denominations (₹10, ₹20, ₹50, ₹100) to return exact change to customers promptly.
                  </div>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-warning mt-1"></i>
                  <div>
                    <strong className="text-dark">Polite Greetings:</strong> Greet customers with "Namaste" or "Kem Chho", confirm order number, and hand over the invoice bill.
                  </div>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-warning mt-1"></i>
                  <div>
                    <strong className="text-dark">Immediate Status Update:</strong> Click "Confirm Delivered" on your dashboard right after cash collection so the backend updates the order and settles the trip.
                  </div>
                </li>
                <li className="d-flex align-items-start gap-2">
                  <i className="bi bi-check-circle-fill text-warning mt-1"></i>
                  <div>
                    <strong className="text-dark">Safe Transit:</strong> Always wear a safety helmet and follow Surat city traffic signals while riding.
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
