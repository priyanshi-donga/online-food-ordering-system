import React from 'react';

const Loading = ({ fullPage = false, text = 'Loading...', skeleton = false, count = 4 }) => {
  if (skeleton) {
    return (
      <div className="row g-4">
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="col-12 col-md-6 col-lg-3">
            <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden skeleton-card">
              <div className="skeleton-box" style={{ height: '180px' }} />
              <div className="card-body p-3">
                <div className="skeleton-box mb-2" style={{ height: '20px', width: '70%' }} />
                <div className="skeleton-box mb-2" style={{ height: '14px', width: '90%' }} />
                <div className="skeleton-box mb-3" style={{ height: '14px', width: '50%' }} />
                <div className="d-flex justify-content-between align-items-center">
                  <div className="skeleton-box" style={{ height: '24px', width: '30%' }} />
                  <div className="skeleton-box" style={{ height: '36px', width: '40%', borderRadius: '20px' }} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (fullPage) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center min-vh-50 py-5">
        <div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }} role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3 text-muted fw-semibold">{text}</p>
      </div>
    );
  }

  return (
    <div className="d-flex align-items-center justify-content-center py-4">
      <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
      <span className="text-muted small">{text}</span>
    </div>
  );
};

export default Loading;
