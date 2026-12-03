import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ErrorMessage from '../../components/ErrorMessage';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.registeredEmail || localStorage.getItem('last_registered_email') || ''
  );
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.successMessage || '');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      localStorage.setItem('last_registered_email', email.trim());
      const loggedUser = await login({ email, password });
      // Redirect based on user role
      if (loggedUser.role === 'admin') {
        navigate('/admin');
      } else if (loggedUser.role === 'delivery_boy') {
        navigate('/delivery');
      } else {
        navigate(from === '/login' ? '/' : from, { replace: true });
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Invalid email or password.');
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
                <i className="bi bi-person-lock fs-2" />
              </div>
              <h3 className="fw-bold text-dark brand-title">Welcome Back</h3>
              <p className="text-muted small">Sign in to your Surat Rasoi account</p>
            </div>

            {success && (
              <div className="alert alert-success d-flex align-items-center rounded-3 py-2 px-3 mb-3 small" role="alert">
                <i className="bi bi-check-circle-fill me-2 fs-5" />
                <div className="flex-grow-1">{success}</div>
                <button type="button" className="btn-close ms-2" onClick={() => setSuccess('')} />
              </div>
            )}

            <ErrorMessage message={error} onClose={() => setError('')} />

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0 rounded-start-pill text-muted px-3">
                    <i className="bi bi-envelope" />
                  </span>
                  <input
                    type="email"
                    className="form-control bg-light border-start-0 rounded-end-pill py-2"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <label className="form-label fw-semibold small text-muted">Password</label>
                  <Link
                    to="/forgot-password"
                    state={{ email: email.trim() }}
                    className="text-primary small text-decoration-none hover-underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0 rounded-start-pill text-muted px-3">
                    <i className="bi bi-key" />
                  </span>
                  <input
                    type="password"
                    className="form-control bg-light border-start-0 rounded-end-pill py-2"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 rounded-pill py-2 mt-3 fw-bold"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <div className="text-center mt-4 pt-3 border-top">
              <p className="text-muted small mb-0">
                Don't have an account?{' '}
                <Link to="/register" className="text-primary fw-bold text-decoration-none">
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
