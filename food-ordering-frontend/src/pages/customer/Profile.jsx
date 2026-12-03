import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import {
  validateName,
  validateIndianPhone,
  getPasswordChecks,
} from '../../utils/whatsappAndValidation';

export default function Profile() {
  const { user, login } = useAuth();

  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    phoneno: user?.phoneno || '',
    email: user?.email || '',
  });

  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phoneno: user.phoneno || '',
        email: user.email || '',
      });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess('');

    const nameCheck = validateName(profileData.name);
    if (!nameCheck.isValid) {
      setProfileError(nameCheck.message);
      return;
    }

    const phoneCheck = validateIndianPhone(profileData.phoneno);
    if (!phoneCheck.isValid) {
      setProfileError(phoneCheck.message);
      return;
    }

    try {
      setLoading(true);
      const updatedUser = await authService.updateProfile({
        name: profileData.name.trim(),
        phoneno: phoneCheck.digits,
      });
      // Update local storage user
      localStorage.setItem('user', JSON.stringify(updatedUser));
      localStorage.setItem('last_whatsapp_phone', phoneCheck.digits);
      setProfileSuccess('Profile updated successfully!');
    } catch (err) {
      setProfileError(err?.friendlyMessage || err?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess('');

    const pwdCheck = getPasswordChecks(passwordData.new_password);
    if (!pwdCheck.isValid) {
      setPasswordError(pwdCheck.message);
      return;
    }

    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    try {
      setLoading(true);
      await authService.changePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
      });
      setPasswordSuccess('Password changed successfully! Keep it safe.');
      setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPasswordError(err?.message || 'Failed to change password. Please check your current password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page py-5">
      <div className="container" style={{ maxWidth: '850px' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              My Account
            </h1>
            <p className="text-muted small mb-0">Manage your profile, credentials and saved preferences</p>
          </div>
          <div className="d-flex gap-2">
            <Link to="/orders" className="btn btn-outline-primary btn-sm rounded-pill px-3">
              <i className="bi bi-bag-check me-1"></i> My Orders
            </Link>
            <Link to="/menu" className="btn btn-outline-secondary btn-sm rounded-pill px-3">
              <i className="bi bi-egg-fried me-1"></i> Order Food
            </Link>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white mb-4">
          <div className="card-header bg-light border-0 p-2">
            <ul className="nav nav-pills nav-fill">
              <li className="nav-item">
                <button
                  className={`nav-link rounded-3 fw-semibold ${activeTab === 'profile' ? 'active' : 'text-secondary'}`}
                  onClick={() => setActiveTab('profile')}
                >
                  <i className="bi bi-person-circle me-2"></i> Profile Information
                </button>
              </li>
              <li className="nav-item">
                <button
                  className={`nav-link rounded-3 fw-semibold ${activeTab === 'password' ? 'active' : 'text-secondary'}`}
                  onClick={() => setActiveTab('password')}
                >
                  <i className="bi bi-shield-lock me-2"></i> Change Password
                </button>
              </li>
            </ul>
          </div>

          <div className="card-body p-4 p-md-5">
            {activeTab === 'profile' ? (
              <div>
                <h5 className="fw-bold text-dark mb-4">Personal Details</h5>

                {profileSuccess && (
                  <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {profileSuccess}
                    <button type="button" className="btn-close" onClick={() => setProfileSuccess('')}></button>
                  </div>
                )}

                <ErrorMessage message={profileError} onClose={() => setProfileError(null)} />

                <form onSubmit={handleProfileSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Full Name</label>
                      <input
                        type="text"
                        className="form-control rounded-3"
                        value={profileData.name}
                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">
                        Mobile Number (10 Digits) *
                      </label>
                      <div className="input-group">
                        <span className="input-group-text bg-light">+91</span>
                        <input
                          type="tel"
                          maxLength={10}
                          className="form-control rounded-end-3"
                          placeholder="9876543210"
                          value={profileData.phoneno}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              phoneno: e.target.value.replace(/\D/g, '').slice(0, 10),
                            })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Email Address</label>
                      <input
                        type="email"
                        className="form-control rounded-3 bg-light"
                        value={profileData.email}
                        disabled
                        readOnly
                      />
                      <div className="form-text small text-muted">
                        Email cannot be changed directly as it is linked to your verified account.
                      </div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Account Role</label>
                      <div>
                        <span className="badge bg-secondary rounded-pill px-3 py-2 text-capitalize">
                          {user?.role || 'Customer'}
                        </span>
                        {user?.is_verified && (
                          <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-2 ms-2">
                            <i className="bi bi-patch-check-fill me-1"></i> Email Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-top d-flex justify-content-end">
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4"
                      disabled={loading}
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div>
                <h5 className="fw-bold text-dark mb-4">Update Security Password</h5>

                {passwordSuccess && (
                  <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {passwordSuccess}
                    <button type="button" className="btn-close" onClick={() => setPasswordSuccess('')}></button>
                  </div>
                )}

                <ErrorMessage message={passwordError} onClose={() => setPasswordError(null)} />

                <form onSubmit={handlePasswordSubmit}>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label small fw-semibold text-secondary">Current Password</label>
                      <input
                        type="password"
                        className="form-control rounded-3"
                        value={passwordData.old_password}
                        onChange={(e) => setPasswordData({ ...passwordData, old_password: e.target.value })}
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">New Password</label>
                      <input
                        type="password"
                        className="form-control rounded-3"
                        value={passwordData.new_password}
                        onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                        minLength={6}
                        required
                      />
                      <div className="form-text small text-muted">Minimum 6 characters.</div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Confirm New Password</label>
                      <input
                        type="password"
                        className="form-control rounded-3"
                        value={passwordData.confirm_password}
                        onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                        minLength={6}
                        required
                      />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-top d-flex justify-content-end">
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4"
                      disabled={loading}
                    >
                      {loading ? 'Updating Password...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
