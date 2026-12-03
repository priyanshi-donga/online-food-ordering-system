import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import ErrorMessage from '../../components/ErrorMessage';
import {
  validateName,
  validateEmail,
  validateIndianPhone,
  getPasswordChecks,
} from '../../utils/whatsappAndValidation';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phoneno: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const pwdStatus = getPasswordChecks(formData.password);
  const phoneStatus = validateIndianPhone(formData.phoneno);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phoneno') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData((prev) => ({ ...prev, phoneno: digitsOnly }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nameCheck = validateName(formData.name);
    if (!nameCheck.isValid) {
      setError(nameCheck.message);
      return;
    }

    const emailCheck = validateEmail(formData.email);
    if (!emailCheck.isValid) {
      setError(emailCheck.message);
      return;
    }

    if (!phoneStatus.isValid) {
      setError(phoneStatus.message);
      return;
    }

    if (!pwdStatus.isValid) {
      setError(pwdStatus.message);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const userEmail = formData.email.trim();
    const userPassword = formData.password;

    try {
      await authService.register({
        name: formData.name.trim(),
        email: userEmail,
        phoneno: phoneStatus.digits,
        password: userPassword,
      });
      localStorage.setItem('last_registered_email', userEmail);
      localStorage.setItem('last_whatsapp_phone', phoneStatus.digits);

      // Attempt automatic sign-in for seamless experience
      try {
        await login({ email: userEmail, password: userPassword });
        navigate('/menu', {
          replace: true,
          state: { welcomeMessage: `Welcome to Surat Rasoi, ${formData.name.trim()}!` }
        });
      } catch {
        // If auto-login fails, redirect to login page with prefilled email
        navigate('/login', {
          state: {
            registeredEmail: userEmail,
            successMessage: 'Account created successfully! Please sign in with your password.'
          }
        });
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5 my-auto">
      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-8 col-lg-6">
          <div className="card border-0 rounded-4 shadow-lg p-4 p-sm-5 bg-white">
            <div className="text-center mb-4">
              <div
                className="brand-icon rounded-circle d-inline-flex align-items-center justify-content-center text-white mb-3"
                style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #b33919 0%, #d95328 100%)' }}
              >
                <i className="bi bi-person-plus fs-2" />
              </div>
              <h3 className="fw-bold text-dark brand-title">Create Account</h3>
              <p className="text-muted small">Join Surat Rasoi for delicious food delivery</p>
            </div>

            <ErrorMessage message={error} onClose={() => setError('')} />

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">Full Name</label>
                <input
                  type="text"
                  name="name"
                  className="form-control bg-light rounded-pill py-2 px-3"
                  placeholder="e.g. Ramesh Patel"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">Email Address</label>
                <input
                  type="email"
                  name="email"
                  className="form-control bg-light rounded-pill py-2 px-3"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">
                  Mobile Number (10 Digits for WhatsApp Bill) *
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0 rounded-start-pill fw-semibold text-muted">
                    +91
                  </span>
                  <input
                    type="tel"
                    name="phoneno"
                    maxLength={10}
                    className={`form-control bg-light border-start-0 rounded-end-pill py-2 px-3 ${
                      formData.phoneno
                        ? phoneStatus.isValid
                          ? 'is-valid'
                          : 'is-invalid'
                        : ''
                    }`}
                    placeholder="9876543210"
                    value={formData.phoneno}
                    onChange={handleChange}
                    required
                  />
                </div>
                {formData.phoneno && (
                  <div className={`small mt-1 ${phoneStatus.isValid ? 'text-success' : 'text-danger'}`}>
                    <i className={`bi ${phoneStatus.isValid ? 'bi-check-circle-fill' : 'bi-exclamation-circle'} me-1`} />
                    {phoneStatus.message}
                  </div>
                )}
              </div>

              <div className="row g-2 mb-2">
                <div className="col-12 col-sm-6">
                  <div className="d-flex justify-content-between align-items-center">
                    <label className="form-label fw-semibold small text-muted mb-1">Password *</label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="btn btn-link btn-sm p-0 text-decoration-none small text-muted"
                    >
                      <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} me-1`} />
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="form-control bg-light rounded-pill py-2 px-3"
                    placeholder="Strong password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label fw-semibold small text-muted mb-1">Confirm Password *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    className="form-control bg-light rounded-pill py-2 px-3"
                    placeholder="Re-enter password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Live Password Validation Checklist */}
              {formData.password && (
                <div className="p-3 bg-light rounded-3 mb-3 border">
                  <div className="d-flex justify-content-between align-items-center small fw-semibold mb-2">
                    <span>Password Strength:</span>
                    <span
                      className={
                        pwdStatus.score <= 2
                          ? 'text-danger'
                          : pwdStatus.score <= 4
                          ? 'text-warning'
                          : 'text-success'
                      }
                    >
                      {pwdStatus.score <= 2 ? 'Weak' : pwdStatus.score <= 4 ? 'Medium' : 'Strong'} ({pwdStatus.score}/5)
                    </span>
                  </div>
                  <div className="row g-1 small" style={{ fontSize: '0.76rem' }}>
                    {[
                      { ok: pwdStatus.checks.minLength, text: '8+ Characters' },
                      { ok: pwdStatus.checks.hasUpper, text: '1 Uppercase (A-Z)' },
                      { ok: pwdStatus.checks.hasLower, text: '1 Lowercase (a-z)' },
                      { ok: pwdStatus.checks.hasNumber, text: '1 Number (0-9)' },
                      { ok: pwdStatus.checks.hasSpecial, text: '1 Symbol (@#$!)' },
                    ].map((rule) => (
                      <div key={rule.text} className="col-6">
                        <span className={rule.ok ? 'text-success fw-semibold' : 'text-muted'}>
                          <i className={`bi ${rule.ok ? 'bi-check-circle-fill' : 'bi-circle'} me-1`} />
                          {rule.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary w-100 rounded-pill py-2 mt-3 fw-bold shadow-sm"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Account <i className="bi bi-arrow-right-circle ms-1" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center mt-4 pt-3 border-top">
              <p className="text-muted small mb-0">
                Already have an account?{' '}
                <Link to="/login" className="text-primary fw-bold text-decoration-none">
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
