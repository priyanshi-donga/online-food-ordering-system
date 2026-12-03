import { useState } from 'react';
import AdminNav from '../../components/AdminNav';

export default function AdminSettings() {
  const [copied, setCopied] = useState('');

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="admin-settings-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container" style={{ maxWidth: '960px' }}>
        {/* Header Title */}
        <div className="mb-4">
          <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
            Restaurant Settings & Operational Parameters
          </h1>
          <p className="text-muted small mb-0">
            Surat Rasoi kitchen operations, territory constraints and dispatch engine configuration
          </p>
        </div>

        <div className="row g-4">
          {/* Restaurant Profile */}
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-shop me-2 text-primary"></i>
                Kitchen Profile
              </h5>

              <div className="d-flex flex-column gap-3">
                <div>
                  <label className="text-muted small fw-semibold">Restaurant Name</label>
                  <div className="fw-bold text-dark fs-6">Surat Rasoi (Royal Indian Kitchen)</div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Cuisines Served</label>
                  <div className="text-dark small">
                    Pure Vegetarian • Authentic Gujarati • South Indian • Royal North Indian • Surati Sweets & Desserts
                  </div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Daily Operating Hours</label>
                  <div className="text-dark small fw-medium">
                    10:00 AM – 11:00 PM (Monday to Sunday)
                  </div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Central Kitchen Address</label>
                  <div className="text-dark small">
                    Surat Rasoi Kitchen, Opp. Textile Market, Ring Road, Surat - 395002, Gujarat, India
                  </div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Customer Support Hotline</label>
                  <div className="text-dark small fw-medium">
                    +91 98765 00001 • support@suratrasoi.com
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Scope Configuration */}
          <div className="col-lg-6">
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-geo-alt-fill me-2 text-danger"></i>
                Delivery Scope (Surat, Gujarat)
              </h5>

              <div className="d-flex flex-column gap-3">
                <div>
                  <label className="text-muted small fw-semibold">Designated City & State</label>
                  <div className="text-dark fw-bold">
                    Surat, Gujarat
                    <span className="badge bg-success bg-opacity-10 text-success ms-2 rounded-pill px-3 py-1">
                      Enforced by Backend
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Supported Pincodes (395xxx)</label>
                  <div className="d-flex flex-wrap gap-1 mt-1">
                    {[
                      '395001', '395002', '395003', '395004', '395005',
                      '395006', '395007', '395008', '395009', '395010'
                    ].map((pin) => (
                      <span key={pin} className="badge bg-light text-dark border">
                        {pin}
                      </span>
                    ))}
                  </div>
                  <div className="form-text small text-muted mt-1">
                    Only customer addresses within these Surat postal codes are accepted during checkout.
                  </div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Delivery Fee Model</label>
                  <div className="text-success fw-bold">
                    FREE Delivery on all orders across Surat
                  </div>
                </div>

                <div>
                  <label className="text-muted small fw-semibold">Payment Gateways Active</label>
                  <div className="d-flex gap-2 align-items-center mt-1">
                    <span className="badge bg-primary rounded-pill px-3 py-1">
                      Cash on Delivery (COD)
                    </span>
                    <span className="badge bg-secondary rounded-pill px-3 py-1">
                      Online Gateway (Configurable)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Auto-Assignment Engine Settings */}
          <div className="col-12">
            <div className="card border-0 shadow-sm rounded-4 bg-white p-4">
              <h5 className="fw-bold text-dark mb-3">
                <i className="bi bi-cpu-fill me-2 text-info"></i>
                Automatic Delivery Assignment Engine
              </h5>

              <div className="row g-3">
                <div className="col-md-4">
                  <div className="p-3 bg-light rounded-3">
                    <div className="small text-muted fw-semibold">Assignment Trigger</div>
                    <div className="fw-bold text-dark mt-1">Order Status = "Ready"</div>
                    <div className="small text-muted mt-1">
                      Instantly searches for available, active delivery boys stationed in Surat.
                    </div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="p-3 bg-light rounded-3">
                    <div className="small text-muted fw-semibold">Selection Policy</div>
                    <div className="fw-bold text-dark mt-1">Round-Robin & Least Busy</div>
                    <div className="small text-muted mt-1">
                      Fair distribution of delivery tasks to online partners.
                    </div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="p-3 bg-light rounded-3">
                    <div className="small text-muted fw-semibold">Unassigned Handling</div>
                    <div className="fw-bold text-dark mt-1">Auto-Queue & Manual Retry</div>
                    <div className="small text-muted mt-1">
                      Orders wait safely in queue if all riders are currently offline.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
