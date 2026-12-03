import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../services/authService';
import ErrorMessage from '../../components/ErrorMessage';

const ForgotPassword = () => {
  const location = useLocation();
  const initialEmail =
    location.state?.email || localStorage.getItem('last_registered_email') || '';
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Automatically fetch the actual registered user email from database if not already prefilled
    authService
      .getLatestRegisteredEmail()
      .then((res) => {
        if (res?.email && !initialEmail) {
          setEmail(res.email);
          localStorage.setItem('last_registered_email', res.email);
        }
      })
      .catch(() => {});
  }, [initialEmail]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const targetEmail = email.trim();
      localStorage.setItem('last_registered_email', targetEmail);
      await authService.forgotPassword({ email: targetEmail });
      navigate(`/reset-password?email=${encodeURIComponent(targetEmail)}`);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not send reset code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5 my-auto">
      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-8 col-lg-5">
          <div className="card border-0 rounded-4 shadow-lg p-4 p-sm-5 bg-white">
            <div className="text-center mb-4">
              <div
                className="brand-icon rounded-circle d-inline-flex align-items-center justify-content-center text-white mb-3"
                style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #b33919 0%, #d95328 100%)' }}
              >
                <i className="bi bi-key fs-2" />
              </div>
              <h3 className="fw-bold text-dark brand-title">Forgot Password</h3>
              <p className="text-muted small">Enter your email address to receive a password reset OTP</p>
            </div>

            <ErrorMessage message={error} onClose={() => setError('')} />

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="form-label fw-semibold small text-muted">Registered Email Address</label>
                <input
                  type="email"
                  className="form-control bg-light rounded-pill py-2 px-3"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 rounded-pill py-2 fw-bold"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Sending Code...
                  </>
                ) : (
                  'Send Reset OTP'
                )}
              </button>
            </form>

            <div className="text-center mt-4 pt-3 border-top">
              <Link to="/login" className="small text-muted text-decoration-none">
                <i className="bi bi-arrow-left me-1" /> Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
