import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import ErrorMessage from '../../components/ErrorMessage';
import { getPasswordChecks, validateEmail } from '../../utils/whatsappAndValidation';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const emailParam = searchParams.get('email') || '';
  const [email, setEmail] = useState(emailParam);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const pwdStatus = getPasswordChecks(newPassword);

  const handleResendOtp = async () => {
    if (!email.trim()) {
      setError('Please enter your email address first.');
      return;
    }
    try {
      setResending(true);
      setError('');
      setSuccess('');
      await authService.forgotPassword({ email: email.trim() });
      setSuccess('New OTP sent to dongapiyu011@gmail.com!');
    } catch (err) {
      setError(err.friendlyMessage || 'Please wait a moment before requesting a new OTP.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const emailCheck = validateEmail(email);
    if (!emailCheck.isValid) {
      setError(emailCheck.message);
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter a valid 6-digit numeric OTP.');
      return;
    }

    if (!pwdStatus.isValid) {
      setError(pwdStatus.message);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        new_password: newPassword,
      });

      setSuccess(res.message || 'Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setError(err.friendlyMessage || 'Password reset failed. Please verify your OTP.');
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
                <i className="bi bi-shield-lock fs-2" />
              </div>
              <h3 className="fw-bold text-dark brand-title">Reset Password</h3>
              <p className="text-muted small">Enter the OTP sent to your email along with your new password</p>
            </div>

            <ErrorMessage message={error} onClose={() => setError('')} />

            {success && (
              <div className="alert alert-success border-0 rounded-4 p-3 mb-3 d-flex align-items-center">
                <i className="bi bi-check-circle-fill fs-5 me-2" />
                <span className="small fw-semibold">{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">Email Address</label>
                <input
                  type="email"
                  className="form-control bg-light rounded-pill py-2 px-3"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label fw-semibold small text-muted mb-0">Reset OTP</label>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resending}
                    className="btn btn-link btn-sm p-0 text-primary text-decoration-none fw-semibold"
                  >
                    {resending ? 'Sending...' : 'Resend OTP'}
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  className="form-control bg-light rounded-pill py-2 text-center fs-4 fw-bold letter-spacing-1"
                  placeholder="------"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">New Password</label>
                <input
                  type="password"
                  className="form-control bg-light rounded-pill py-2 px-3"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold small text-muted">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control bg-light rounded-pill py-2 px-3"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 rounded-pill py-2 fw-bold"
                disabled={loading || otp.length < 4}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Resetting Password...
                  </>
                ) : (
                  'Confirm & Reset Password'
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

export default ResetPassword;
