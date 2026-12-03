import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="not-found-page py-5 my-5 text-center">
      <div className="container" style={{ maxWidth: '600px' }}>
        <div className="mb-4">
          <span
            className="rounded-circle d-inline-flex align-items-center justify-content-center text-primary bg-primary bg-opacity-10"
            style={{ width: '100px', height: '100px', fontSize: '3rem' }}
          >
            <i className="bi bi-compass"></i>
          </span>
        </div>
        <h1 className="display-4 fw-bold text-dark mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
          404 - Page Not Found
        </h1>
        <p className="text-secondary mb-4">
          The culinary delight or page you are looking for does not exist or has been moved to a new section.
        </p>
        <div className="d-flex justify-content-center gap-3">
          <Link to="/" className="btn btn-primary rounded-pill px-4">
            <i className="bi bi-house me-1"></i> Back to Home
          </Link>
          <Link to="/menu" className="btn btn-outline-secondary rounded-pill px-4">
            <i className="bi bi-egg-fried me-1"></i> Explore Menu
          </Link>
        </div>
      </div>
    </div>
  );
}
