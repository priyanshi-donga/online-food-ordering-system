import { useState, useEffect } from 'react';
import { foodService } from '../../services/foodService';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';

const DEFAULT_FOOD_IMG = 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80';

export default function AdminFoods() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Search & Filter
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal State for Add / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    description: '',
    price: '',
    image: '',
    is_available: true,
  });

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchFoodsAndCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const [catsRes, foodsRes] = await Promise.all([
        foodService.getCategories(true),
        foodService.getFoods({
          page,
          size: 10,
          search: search || undefined,
          category_id: selectedCategory || undefined,
        }),
      ]);

      setCategories(catsRes || []);
      if (foodsRes && foodsRes.items) {
        setFoods(foodsRes.items);
        setTotalPages(foodsRes.pages || 1);
      } else if (Array.isArray(foodsRes)) {
        setFoods(foodsRes);
        setTotalPages(1);
      } else {
        setFoods([]);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load foods and categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoodsAndCategories();
  }, [page, selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchFoodsAndCategories();
  };

  const handleOpenAddModal = () => {
    setEditingFood(null);
    setFormData({
      name: '',
      category_id: categories.length > 0 ? categories[0].id : '',
      description: '',
      price: '',
      image: '',
      is_available: true,
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (food) => {
    setEditingFood(food);
    setFormData({
      name: food.name,
      category_id: food.category_id,
      description: food.description || '',
      price: String(food.price),
      image: food.image || '',
      is_available: food.is_available,
    });
    setShowModal(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg('');

    if (!formData.name.trim()) {
      setError('Food name is required.');
      return;
    }
    if (!formData.category_id) {
      setError('Please select a category.');
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      setError('Please enter a valid price greater than 0.');
      return;
    }

    try {
      setModalLoading(true);
      const payload = {
        name: formData.name.trim(),
        category_id: Number(formData.category_id),
        description: formData.description.trim() || undefined,
        price: Number(formData.price),
        image: formData.image.trim() || undefined,
        is_available: Boolean(formData.is_available),
      };

      if (editingFood) {
        await adminService.updateFood(editingFood.id, payload);
        setSuccessMsg(`Dish '${payload.name}' updated successfully!`);
      } else {
        await adminService.createFood(payload);
        setSuccessMsg(`New dish '${payload.name}' created successfully!`);
      }

      setShowModal(false);
      fetchFoodsAndCategories();
    } catch (err) {
      setError(err?.message || 'Failed to save food dish.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleAvailability = async (food) => {
    try {
      await adminService.updateFood(food.id, {
        is_available: !food.is_available,
      });
      setSuccessMsg(`'${food.name}' is now ${!food.is_available ? 'Available' : 'Unavailable'}.`);
      fetchFoodsAndCategories();
    } catch (err) {
      setError(err?.message || 'Failed to toggle dish availability.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      await adminService.deleteFood(deleteTarget.id);
      setSuccessMsg(`Dish '${deleteTarget.name}' has been deactivated.`);
      setDeleteTarget(null);
      fetchFoodsAndCategories();
    } catch (err) {
      setError(err?.message || 'Failed to delete food item.');
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="admin-foods-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Menu & Food Management
            </h1>
            <p className="text-muted small mb-0">Create, edit, set prices, and control dish availability</p>
          </div>
          <button
            onClick={handleOpenAddModal}
            className="btn btn-primary rounded-pill px-4 shadow-sm"
          >
            <i className="bi bi-plus-lg me-1"></i> Add New Dish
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

        {/* Filter & Search Bar */}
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
                  placeholder="Search dish by name or description..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="col-12 col-md-4">
              <select
                className="form-select"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-3 d-flex gap-2">
              <button type="submit" className="btn btn-primary flex-grow-1 rounded-pill">
                Filter
              </button>
              {(search || selectedCategory) && (
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('');
                    setPage(1);
                    fetchFoodsAndCategories();
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Foods Table */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          {loading ? (
            <div className="p-5">
              <Loading message="Loading dishes..." />
            </div>
          ) : foods.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-egg-fried fs-2"></i>
              <p className="mt-2 mb-0">No dishes found matching your criteria.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>Dish</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Live Availability</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {foods.map((food) => (
                    <tr key={food.id}>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          <img
                            src={food.image || DEFAULT_FOOD_IMG}
                            alt={food.name}
                            className="rounded-3 object-fit-cover shadow-sm"
                            style={{ width: '48px', height: '48px' }}
                            onError={(e) => {
                              e.target.src = DEFAULT_FOOD_IMG;
                            }}
                          />
                          <div>
                            <div className="fw-bold text-dark">{food.name}</div>
                            {food.description && (
                              <div
                                className="text-muted small text-truncate"
                                style={{ maxWidth: '300px', fontSize: '0.78rem' }}
                              >
                                {food.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          {food.category_name || `Category #${food.category_id}`}
                        </span>
                      </td>
                      <td className="fw-bold text-primary">₹{Number(food.price).toFixed(2)}</td>
                      <td>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input cursor-pointer"
                            type="checkbox"
                            role="switch"
                            id={`switch-${food.id}`}
                            checked={food.is_available}
                            onChange={() => handleToggleAvailability(food)}
                          />
                          <label
                            className={`form-check-label small fw-semibold cursor-pointer ${
                              food.is_available ? 'text-success' : 'text-danger'
                            }`}
                            htmlFor={`switch-${food.id}`}
                          >
                            {food.is_available ? 'Available' : 'Sold Out'}
                          </label>
                        </div>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            onClick={() => handleOpenEditModal(food)}
                            className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                            title="Edit Dish"
                          >
                            <i className="bi bi-pencil me-1"></i> Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(food)}
                            className="btn btn-sm btn-outline-danger rounded-pill px-3"
                            title="Deactivate Dish"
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

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content rounded-4 border-0 shadow">
                <form onSubmit={handleModalSubmit}>
                  <div className="modal-header border-bottom py-3 px-4">
                    <h5 className="modal-title fw-bold text-dark">
                      {editingFood ? `Edit Dish: ${editingFood.name}` : 'Add New Royal Dish'}
                    </h5>
                    <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                  </div>

                  <div className="modal-body p-4">
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-semibold text-secondary">Dish Name *</label>
                        <input
                          type="text"
                          className="form-control rounded-3"
                          placeholder="e.g. Paneer Tikka Masala"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          required
                          minLength={2}
                          maxLength={150}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Category *</label>
                        <select
                          className="form-select rounded-3"
                          value={formData.category_id}
                          onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                          required
                        >
                          <option value="">Select Category</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Price (₹) *</label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          className="form-control rounded-3"
                          placeholder="250.00"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          required
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-secondary">Image URL</label>
                        <input
                          type="url"
                          className="form-control rounded-3"
                          placeholder="https://example.com/dish.jpg"
                          value={formData.image}
                          onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                        />
                        <div className="form-text small text-muted">
                          Provide an HTTPS food photo URL or leave blank for curated defaults.
                        </div>
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-secondary">Description</label>
                        <textarea
                          rows="3"
                          className="form-control rounded-3"
                          placeholder="Describe ingredients, culinary flavors, spices, serving portions..."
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
                            id="modalAvailableSwitch"
                            checked={formData.is_available}
                            onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                          />
                          <label className="form-check-label fw-semibold text-dark" htmlFor="modalAvailableSwitch">
                            Available for Order Now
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
                      {modalLoading ? 'Saving...' : editingFood ? 'Save Changes' : 'Create Dish'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          show={!!deleteTarget}
          title="Deactivate Dish"
          message={`Are you sure you want to deactivate '${deleteTarget?.name}'? Customers will no longer be able to view or order it.`}
          confirmLabel={deleteLoading ? 'Deactivating...' : 'Yes, Deactivate'}
          confirmVariant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </div>
  );
}
