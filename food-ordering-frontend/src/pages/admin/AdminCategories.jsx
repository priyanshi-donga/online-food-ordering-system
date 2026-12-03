import { useState, useEffect } from 'react';
import { foodService } from '../../services/foodService';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Add / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', is_active: true });
  const [modalLoading, setModalLoading] = useState(false);

  // Delete / Deactivate dialog
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await foodService.getCategories(true); // include_inactive = true
      setCategories(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setFormData({ name: '', description: '', is_active: true });
    setShowModal(true);
  };

  const handleOpenEditModal = (cat) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      description: cat.description || '',
      is_active: cat.is_active,
    });
    setShowModal(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Category name is required.');
      return;
    }

    try {
      setModalLoading(true);
      setError(null);
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        is_active: Boolean(formData.is_active),
      };

      if (editingCategory) {
        await adminService.updateCategory(editingCategory.id, payload);
        setSuccessMsg(`Category '${payload.name}' updated successfully!`);
      } else {
        await adminService.createCategory(payload);
        setSuccessMsg(`New category '${payload.name}' added successfully!`);
      }

      setShowModal(false);
      fetchCategories();
    } catch (err) {
      setError(err?.message || 'Failed to save category.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      await adminService.updateCategory(cat.id, {
        is_active: !cat.is_active,
      });
      setSuccessMsg(`Category '${cat.name}' is now ${!cat.is_active ? 'Active' : 'Inactive'}.`);
      fetchCategories();
    } catch (err) {
      setError(err?.message || 'Failed to toggle category status.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      await adminService.deleteCategory(deleteTarget.id);
      setSuccessMsg(`Category '${deleteTarget.name}' has been deleted/deactivated.`);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err) {
      setError(err?.message || 'Failed to delete category.');
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="admin-categories-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Menu Categories
            </h1>
            <p className="text-muted small mb-0">Organize and structure dishes across the restaurant menu</p>
          </div>
          <button
            onClick={handleOpenAddModal}
            className="btn btn-primary rounded-pill px-4 shadow-sm"
          >
            <i className="bi bi-plus-lg me-1"></i> Add Category
          </button>
        </div>

        {successMsg && (
          <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
            <i className="bi bi-check-circle-fill me-2"></i>
            {successMsg}
            <button type="button" className="btn-close" onClick={() => setSuccessMsg('')}></button>
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {/* Categories Table */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold text-dark mb-0">Category List</h5>
            <span className="badge bg-light text-dark rounded-pill px-3 py-1">
              {categories.length} Categories
            </span>
          </div>

          {loading ? (
            <div className="p-5">
              <Loading message="Loading categories..." />
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-grid fs-2"></i>
              <p className="mt-2 mb-0">No categories found. Create one to start building your menu!</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="fw-bold text-dark">#{cat.id}</td>
                      <td className="fw-semibold text-dark">{cat.name}</td>
                      <td className="text-secondary small">{cat.description || '—'}</td>
                      <td>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input cursor-pointer"
                            type="checkbox"
                            role="switch"
                            id={`cat-switch-${cat.id}`}
                            checked={cat.is_active}
                            onChange={() => handleToggleActive(cat)}
                          />
                          <label
                            className={`form-check-label small fw-semibold cursor-pointer ${
                              cat.is_active ? 'text-success' : 'text-danger'
                            }`}
                            htmlFor={`cat-switch-${cat.id}`}
                          >
                            {cat.is_active ? 'Active' : 'Inactive'}
                          </label>
                        </div>
                      </td>
                      <td className="text-muted small">
                        {new Date(cat.created_at).toLocaleDateString()}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            onClick={() => handleOpenEditModal(cat)}
                            className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                          >
                            <i className="bi bi-pencil me-1"></i> Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(cat)}
                            className="btn btn-sm btn-outline-danger rounded-pill px-3"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content rounded-4 border-0 shadow">
                <form onSubmit={handleModalSubmit}>
                  <div className="modal-header border-bottom py-3 px-4">
                    <h5 className="modal-title fw-bold text-dark">
                      {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Create New Category'}
                    </h5>
                    <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                  </div>

                  <div className="modal-body p-4">
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-semibold text-secondary">Category Name *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. Starters, Biryani, Curries, Desserts"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          required
                          minLength={2}
                          maxLength={100}
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-secondary">Description</label>
                        <textarea
                          rows="3"
                          className="form-control rounded-3"
                          placeholder="Brief description of dishes in this category..."
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        ></textarea>
                      </div>

                      <div className="col-12">
                        <div className="form-check form-switch mt-2">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            id="catModalSwitch"
                            checked={formData.is_active}
                            onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                          />
                          <label className="form-check-label fw-semibold text-dark" htmlFor="catModalSwitch">
                            Active & Visible in Menu
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer border-top py-3 px-4">
                    <button
                      type="button"
                      className="btn btn-outline-secondary rounded-pill px-4"
                      onClick={() => setShowModal(false)}
                      disabled={modalLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4"
                      disabled={modalLoading}
                    >
                      {modalLoading ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        <ConfirmDialog
          show={!!deleteTarget}
          title="Delete Category"
          message={`Are you sure you want to deactivate '${deleteTarget?.name}'?`}
          confirmLabel={deleteLoading ? 'Deactivating...' : 'Yes, Deactivate'}
          confirmVariant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </div>
  );
}
