import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Status toggle confirmation
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  // Role change modal
  const [roleTarget, setRoleTarget] = useState(null);
  const [selectedNewRole, setSelectedNewRole] = useState('');
  const [roleLoading, setRoleLoading] = useState(false);

  // Add new user / delivery boy modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    phoneno: '',
    password: '',
    role: 'delivery_boy',
    is_available: true,
  });

  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    try {
      setAddLoading(true);
      setError(null);
      await adminService.createUser(newUserForm);
      setSuccessMsg(`New ${newUserForm.role.replace('_', ' ')} '${newUserForm.name}' created successfully!`);
      setShowAddModal(false);
      setNewUserForm({
        name: '',
        email: '',
        phoneno: '',
        password: '',
        role: 'delivery_boy',
        is_available: true,
      });
      fetchUsers();
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to create user.');
    } finally {
      setAddLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, size: 10 };
      if (roleFilter) params.role = roleFilter;
      if (activeFilter !== '') params.is_active = activeFilter === 'true';
      if (search) params.search = search;

      const res = await adminService.getUsers(params);
      if (res && res.items) {
        setUsers(res.items);
        setTotalPages(res.pages || 1);
        setTotalCount(res.total || 0);
      } else {
        setUsers([]);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load users list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, roleFilter, activeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleToggleStatusClick = (u) => {
    setStatusTarget(u);
  };

  const confirmToggleStatus = async () => {
    if (!statusTarget) return;
    try {
      setStatusLoading(true);
      const newActive = !statusTarget.is_active;
      await adminService.updateUserStatus(statusTarget.id, newActive);
      setSuccessMsg(`User '${statusTarget.name}' has been ${newActive ? 'activated' : 'blocked'}.`);
      setStatusTarget(null);
      fetchUsers();
    } catch (err) {
      setError(err?.message || 'Failed to update user status.');
      setStatusTarget(null);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleRoleChangeClick = (u) => {
    setRoleTarget(u);
    setSelectedNewRole(u.role);
  };

  const handleToggleOnline = async (u) => {
    try {
      setError(null);
      const nextOnline = !u.is_available;
      await adminService.updateUserAvailability(u.id, nextOnline);
      setSuccessMsg(
        `Delivery Boy '${u.name}' is now ${nextOnline ? 'ONLINE (Available) — waiting orders have been auto-assigned!' : 'OFFLINE'}.`
      );
      fetchUsers();
    } catch (err) {
      setError(err?.friendlyMessage || err?.message || 'Failed to toggle availability.');
    }
  };

  const confirmRoleChange = async () => {
    if (!roleTarget || !selectedNewRole) return;
    try {
      setRoleLoading(true);
      await adminService.updateUserRole(roleTarget.id, selectedNewRole);
      setSuccessMsg(`Role for '${roleTarget.name}' updated to '${selectedNewRole}'.`);
      setRoleTarget(null);
      fetchUsers();
    } catch (err) {
      setError(err?.message || 'Failed to change user role.');
      setRoleTarget(null);
    } finally {
      setRoleLoading(false);
    }
  };

  return (
    <div className="admin-users-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Users & Staff Management
            </h1>
            <p className="text-muted small mb-0">Manage customer accounts, delivery personnel and admin privileges</p>
          </div>
          <div className="d-flex gap-2">
            <button
              onClick={fetchUsers}
              className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
              disabled={loading}
            >
              <i className="bi bi-arrow-clockwise me-1"></i> Refresh
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="btn btn-primary btn-sm rounded-pill px-3 shadow-sm"
            >
              <i className="bi bi-person-plus-fill me-1"></i> Add Staff / Delivery Boy
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            {successMsg}
            <button type="button" className="btn-close" onClick={() => setSuccessMsg('')}></button>
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {/* Filters */}
        <div className="card border-0 shadow-sm rounded-4 bg-white p-3 mb-4">
          <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
            <div className="col-12 col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <i className="bi bi-search text-muted"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by user name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Roles</option>
                <option value="user">Customer (user)</option>
                <option value="delivery_boy">Delivery Partner (delivery_boy)</option>
                <option value="admin">Administrator (admin)</option>
              </select>
            </div>

            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                <option value="true">Active</option>
                <option value="false">Blocked</option>
              </select>
            </div>

            <div className="col-12 col-md-2 d-flex gap-2">
              <button type="submit" className="btn btn-primary flex-grow-1 rounded-pill">
                Filter
              </button>
              {(search || roleFilter || activeFilter) && (
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill"
                  onClick={() => {
                    setSearch('');
                    setRoleFilter('');
                    setActiveFilter('');
                    setPage(1);
                    fetchUsers();
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Users Table */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold text-dark mb-0">System Users</h5>
            <span className="badge bg-light text-dark rounded-pill px-3 py-1">
              Total {totalCount} Users
            </span>
          </div>

          {loading ? (
            <div className="p-5">
              <Loading message="Loading system users..." />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-people fs-2"></i>
              <p className="mt-2 mb-0">No users match the search criteria.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>User</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Email Verification</th>
                    <th>Account Status</th>
                    <th>Joined</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="fw-bold text-dark">{u.name}</div>
                        <div className="text-muted small">{u.email}</div>
                      </td>
                      <td className="text-secondary small">{u.phoneno || '—'}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span
                            className={`badge rounded-pill px-3 py-1 text-capitalize ${
                              u.role === 'admin'
                                ? 'bg-danger text-white'
                                : u.role === 'delivery_boy'
                                ? 'bg-info text-white'
                                : 'bg-light text-dark border'
                            }`}
                          >
                            {u.role === 'delivery_boy' ? 'Delivery Boy' : u.role}
                          </span>
                          {u.role === 'delivery_boy' && (
                            <button
                              type="button"
                              onClick={() => handleToggleOnline(u)}
                              className={`btn btn-sm rounded-pill px-2 py-0 fw-semibold ${
                                u.is_available ? 'btn-success' : 'btn-outline-secondary'
                              }`}
                              style={{ fontSize: '0.72rem' }}
                              title="Click to toggle Online / Offline status"
                            >
                              <i className={`bi ${u.is_available ? 'bi-broadcast' : 'bi-moon'} me-1`}></i>
                              {u.is_available ? 'Online' : 'Offline'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td>
                        {u.is_verified ? (
                          <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-1">
                            <i className="bi bi-check-circle-fill me-1"></i> Verified
                          </span>
                        ) : (
                          <span className="badge bg-warning bg-opacity-10 text-warning rounded-pill px-3 py-1">
                            Pending
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill px-3 py-1 ${
                            u.is_active
                              ? 'bg-success bg-opacity-10 text-success'
                              : 'bg-danger bg-opacity-10 text-danger'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      <td className="text-muted small">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            onClick={() => handleRoleChangeClick(u)}
                            className="btn btn-sm btn-outline-secondary rounded-pill px-2"
                            title="Change Role"
                          >
                            <i className="bi bi-person-gear"></i>
                          </button>
                          <button
                            onClick={() => handleToggleStatusClick(u)}
                            className={`btn btn-sm rounded-pill px-3 ${
                              u.is_active ? 'btn-outline-danger' : 'btn-outline-success'
                            }`}
                            title={u.is_active ? 'Block Account' : 'Unblock Account'}
                          >
                            {u.is_active ? 'Block' : 'Unblock'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="card-footer bg-white border-top py-3 d-flex justify-content-center">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage(p => Math.max(1, p - 1))}>
                    Previous
                  </button>
                </li>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <li key={n} className={`page-item ${page === n ? 'active' : ''}`}>
                    <button className="page-link" onClick={() => setPage(n)}>
                      {n}
                    </button>
                  </li>
                ))}
                <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
                    Next
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Change Role Modal */}
        {roleTarget && (
          <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content rounded-4 border-0 shadow">
                <div className="modal-header border-bottom py-3 px-4">
                  <h5 className="modal-title fw-bold text-dark">Change Role: {roleTarget.name}</h5>
                  <button type="button" className="btn-close" onClick={() => setRoleTarget(null)}></button>
                </div>
                <div className="modal-body p-4">
                  <p className="text-secondary small mb-3">
                    Assign a new security role to <strong>{roleTarget.email}</strong>.
                  </p>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">Select Role</label>
                    <select
                      className="form-select rounded-3"
                      value={selectedNewRole}
                      onChange={(e) => setSelectedNewRole(e.target.value)}
                    >
                      <option value="user">Customer (user)</option>
                      <option value="delivery_boy">Delivery Partner (delivery_boy)</option>
                      <option value="admin">Administrator (admin)</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4"
                    onClick={() => setRoleTarget(null)}
                    disabled={roleLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary rounded-pill px-4"
                    onClick={confirmRoleChange}
                    disabled={roleLoading}
                  >
                    {roleLoading ? 'Updating...' : 'Save Role'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add User / Delivery Boy Modal */}
        {showAddModal && (
          <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content rounded-4 border-0 shadow">
                <form onSubmit={handleAddUserSubmit}>
                  <div className="modal-header border-bottom py-3 px-4">
                    <h5 className="modal-title fw-bold text-dark">Add New Staff / User</h5>
                    <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
                  </div>
                  <div className="modal-body p-4">
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-semibold text-secondary">Full Name *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. Mahesh Patel"
                          value={newUserForm.name}
                          onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Email Address *</label>
                        <input
                          type="email"
                          className="form-control rounded-3"
                          placeholder="mahesh@food.com"
                          value={newUserForm.email}
                          onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Phone Number *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="9876543210"
                          value={newUserForm.phoneno}
                          onChange={(e) => setNewUserForm({ ...newUserForm, phoneno: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Password *</label>
                        <input
                          type="password"
                          className="form-control rounded-3"
                          placeholder="Min 6 characters"
                          value={newUserForm.password}
                          onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                          required
                          minLength={6}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Role *</label>
                        <select
                          className="form-select rounded-3"
                          value={newUserForm.role}
                          onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                        >
                          <option value="delivery_boy">Delivery Boy</option>
                          <option value="admin">Admin</option>
                          <option value="user">Customer</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer border-top py-3 px-4">
                    <button
                      type="button"
                      className="btn btn-outline-secondary rounded-pill px-4"
                      onClick={() => setShowAddModal(false)}
                      disabled={addLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4"
                      disabled={addLoading}
                    >
                      {addLoading ? 'Creating...' : 'Create Account'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Toggle Status Confirmation Dialog */}
        <ConfirmDialog
          show={!!statusTarget}
          title={statusTarget?.is_active ? 'Block User Account' : 'Activate User Account'}
          message={
            statusTarget?.is_active
              ? `Are you sure you want to block ${statusTarget?.name} (${statusTarget?.email})? They will no longer be able to log in.`
              : `Are you sure you want to reactivate ${statusTarget?.name} (${statusTarget?.email})?`
          }
          confirmLabel={
            statusLoading
              ? 'Updating...'
              : statusTarget?.is_active
              ? 'Block Account'
              : 'Reactivate Account'
          }
          confirmVariant={statusTarget?.is_active ? 'danger' : 'success'}
          onConfirm={confirmToggleStatus}
          onCancel={() => setStatusTarget(null)}
        />
      </div>
    </div>
  );
}
