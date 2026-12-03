import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import ErrorMessage from '../../components/ErrorMessage';

const VerifyOtp = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const emailParam = searchParams.get('email') || '';
  const purposeParam = searchParams.get('purpose') || 'registration';

  const [email, setEmail] = useState(emailParam);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  // 60-second cooldown timer for Resend OTP
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await authService.verifyOtp({
        email: email.trim(),
        otp: otp.trim(),
        purpose: purposeParam,
      });

      setSuccessMsg(res.message || 'OTP successfully verified! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setError(err.friendlyMessage || 'Verification failed. Please check your OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    setSuccessMsg('');
    setResending(true);

    try {
      const res = await authService.resendOtp({
        email: email.trim(),
        purpose: purposeParam,
      });
      setSuccessMsg(res.message || 'A fresh verification OTP has been sent.');
      setCooldown(60);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not resend OTP. Please wait and try again.');
    } finally {
      setResending(false);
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
                <i className="bi bi-shield-check fs-2" />
              </div>
              <h3 className="fw-bold text-dark brand-title">Email Verification</h3>
              <p className="text-muted small">
                Enter the 6-digit OTP code sent to <strong className="text-dark">{email}</strong>
              </p>
            </div>

            <ErrorMessage message={error} onClose={() => setError('')} />

            {successMsg && (
              <div className="alert alert-success border-0 rounded-4 p-3 mb-3 d-flex align-items-center">
                <i className="bi bi-check-circle-fill fs-5 me-2" />
                <span className="small fw-semibold">{successMsg}</span>
              </div>
            )}

            <div className="alert alert-warning border-0 rounded-4 p-3 mb-4 bg-light text-muted small">
              <i className="bi bi-info-circle me-1 text-primary" />
              <strong>Tip:</strong> If SMTP is not configured in your environment, the OTP is printed directly in your
              backend terminal console.
            </div>

            <form onSubmit={handleVerify}>
              <div className="mb-3">
                <label className="form-label fw-semibold small text-muted">Confirm Email Address</label>
                <input
                  type="email"
                  className="form-control bg-light rounded-pill py-2 px-3 text-muted"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold small text-muted">6-Digit OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  className="form-control bg-light rounded-pill py-2 text-center fs-3 fw-bold letter-spacing-2"
                  placeholder="------"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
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
                    Verifying...
                  </>
                ) : (
                  'Verify & Activate'
                )}
              </button>
            </form>

            <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
              <button
                type="button"
                className="btn btn-link text-decoration-none p-0 small text-primary"
                onClick={handleResend}
                disabled={cooldown > 0 || resending}
              >
                {resending ? (
                  'Resending...'
                ) : cooldown > 0 ? (
                  `Resend OTP in ${cooldown}s`
                ) : (
                  'Resend OTP'
                )}
              </button>

              <Link to="/login" className="small text-muted text-decoration-none">
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;
