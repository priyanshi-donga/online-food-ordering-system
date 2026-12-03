import React from 'react';

const ErrorMessage = ({ message, onRetry, onClose, title = 'Something went wrong' }) => {
  if (!message) return null;

  return (
    <div className="alert alert-danger border-0 rounded-4 shadow-sm p-3 mb-4 d-flex align-items-start" role="alert">
      <i className="bi bi-exclamation-triangle-fill fs-4 text-danger me-3 flex-shrink-0 mt-1" />
      <div className="flex-grow-1">
        <h6 className="alert-heading fw-bold mb-1">{title}</h6>
        <p className="mb-0 text-dark small">{message}</p>
        {onRetry && (
          <button
            type="button"
            className="btn btn-sm btn-outline-danger mt-2 rounded-pill px-3"
            onClick={onRetry}
          >
            <i className="bi bi-arrow-clockwise me-1" /> Try Again
          </button>
        )}
      </div>
      {onClose && (
        <button
          type="button"
          className="btn-close ms-2"
          aria-label="Close"
          onClick={onClose}
        />
      )}
    </div>
  );
};

export default ErrorMessage;
