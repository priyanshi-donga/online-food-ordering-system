import React from 'react';

const statusStyles = {
  // Order Statuses
  Pending: { bg: '#fff3cd', color: '#856404', icon: 'bi-hourglass-split' },
  Confirmed: { bg: '#cce5ff', color: '#004085', icon: 'bi-check2-circle' },
  Preparing: { bg: '#d1ecf1', color: '#0c5460', icon: 'bi-fire' },
  Ready: { bg: '#e2d9f3', color: '#432874', icon: 'bi-box-seam' },
  Out_for_Delivery: { bg: '#ffe8d6', color: '#a73b00', icon: 'bi-bicycle' },
  Delivered: { bg: '#d4edda', color: '#155724', icon: 'bi-check-all' },
  Cancelled: { bg: '#f8d7da', color: '#721c24', icon: 'bi-x-circle' },

  // Payment Statuses
  Success: { bg: '#d4edda', color: '#155724', icon: 'bi-shield-check' },
  Failed: { bg: '#f8d7da', color: '#721c24', icon: 'bi-shield-x' },
  Refunded: { bg: '#e2e3e5', color: '#383d41', icon: 'bi-arrow-counterclockwise' },

  // Delivery Statuses
  Assigned: { bg: '#e8f4f8', color: '#1d6f8a', icon: 'bi-person-badge' },
  Accepted: { bg: '#cce5ff', color: '#004085', icon: 'bi-hand-thumbs-up' },
  Picked_Up: { bg: '#e2d9f3', color: '#432874', icon: 'bi-bag-check' },
};

const StatusBadge = ({ status, type = 'order' }) => {
  if (!status) return null;

  const style = statusStyles[status] || {
    bg: '#f8f9fa',
    color: '#6c757d',
    icon: 'bi-circle',
  };

  const formattedText = status.replace(/_/g, ' ');

  return (
    <span
      className="badge rounded-pill fw-semibold d-inline-flex align-items-center px-3 py-2"
      style={{
        backgroundColor: style.bg,
        color: style.color,
        fontSize: '0.82rem',
        letterSpacing: '0.3px',
      }}
    >
      <i className={`bi ${style.icon} me-1`} />
      {formattedText}
    </span>
  );
};

export default StatusBadge;
