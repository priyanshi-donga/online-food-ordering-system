import { useState, useEffect } from 'react';
import { foodService } from '../../services/foodService';
import { reviewService } from '../../services/reviewService';
import AdminNav from '../../components/AdminNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [selectedRating, setSelectedRating] = useState('');
  const [search, setSearch] = useState('');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAllReviews = async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch foods first to aggregate their reviews
      const foodsRes = await foodService.getFoods({ size: 50 });
      const foodItems = foodsRes?.items || [];

      // Fetch reviews for each food in parallel
      const reviewPromises = foodItems.map((f) =>
        reviewService.getFoodReviews(f.id).catch(() => [])
      );
      const results = await Promise.all(reviewPromises);

      // Flatten and enrich with food item details
      const aggregated = [];
      results.forEach((revList, idx) => {
        const food = foodItems[idx];
        if (Array.isArray(revList)) {
          revList.forEach((r) => {
            aggregated.push({
              ...r,
              food_name: food.name,
              category_name: food.category_name,
            });
          });
        }
      });

      setReviews(aggregated);
    } catch (err) {
      setError(err?.message || 'Failed to aggregate customer reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllReviews();
  }, []);

  // Filter reviews
  const filteredReviews = reviews.filter((r) => {
    if (selectedRating && String(r.rating) !== String(selectedRating)) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchFood = r.food_name?.toLowerCase().includes(q);
      const matchComment = r.comment?.toLowerCase().includes(q);
      const matchUser = r.user_name?.toLowerCase().includes(q);
      if (!matchFood && !matchComment && !matchUser) return false;
    }
    return true;
  });

  // Calculate metrics
  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
      : '5.0';

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await reviewService.deleteReview(deleteTarget.id);
      setSuccessMsg(`Review #${deleteTarget.id} removed by moderator.`);
      setDeleteTarget(null);
      fetchAllReviews();
    } catch (err) {
      setError(err?.message || 'Failed to remove review.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-reviews-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Customer Ratings & Reviews
            </h1>
            <p className="text-muted small mb-0">Monitor diner feedback, ratings, and moderate customer reviews</p>
          </div>
          <button
            onClick={fetchAllReviews}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Refresh Reviews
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

        {/* Rating Metrics Cards */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white text-center h-100">
              <span className="text-muted small fw-semibold">Overall Restaurant Rating</span>
              <div className="display-4 fw-bold text-dark my-2">{avgRating}</div>
              <div className="d-flex justify-content-center gap-1 text-warning mb-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <i
                    key={s}
                    className={`bi ${
                      s <= Math.round(Number(avgRating)) ? 'bi-star-fill' : 'bi-star'
                    } fs-5`}
                  ></i>
                ))}
              </div>
              <div className="small text-muted">From {totalReviews} customer reviews</div>
            </div>
          </div>

          <div className="col-12 col-md-8">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100 d-flex flex-column justify-content-center">
              <h6 className="fw-bold text-dark mb-3">Rating Breakdown</h6>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviews.filter((r) => r.rating === star).length;
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={star} className="d-flex align-items-center gap-2 mb-2 small">
                    <span className="fw-semibold text-secondary" style={{ width: '60px' }}>
                      {star} Stars
                    </span>
                    <div className="progress flex-grow-1" style={{ height: '8px' }}>
                      <div
                        className="progress-bar bg-warning"
                        role="progressbar"
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                    <span className="text-muted" style={{ width: '45px', textAlign: 'right' }}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="card border-0 shadow-sm rounded-4 bg-white p-3 mb-4">
          <div className="row g-2 align-items-center">
            <div className="col-12 col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <i className="bi bi-search text-muted"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search reviews by dish name or feedback..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="col-6 col-md-4">
              <select
                className="form-select"
                value={selectedRating}
                onChange={(e) => setSelectedRating(e.target.value)}
              >
                <option value="">All Star Ratings</option>
                <option value="5">5 Stars Only</option>
                <option value="4">4 Stars Only</option>
                <option value="3">3 Stars Only</option>
                <option value="2">2 Stars Only</option>
                <option value="1">1 Star Only</option>
              </select>
            </div>

            <div className="col-6 col-md-2">
              <button
                className="btn btn-outline-secondary w-100 rounded-pill"
                onClick={() => {
                  setSearch('');
                  setSelectedRating('');
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold text-dark mb-0">Customer Feedback</h5>
            <span className="badge bg-light text-dark rounded-pill px-3 py-1">
              Showing {filteredReviews.length} Reviews
            </span>
          </div>

          {loading ? (
            <div className="p-5">
              <Loading message="Loading customer reviews..." />
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="text-center p-5 text-muted">
              <i className="bi bi-chat-heart fs-2"></i>
              <p className="mt-2 mb-0">No reviews found matching the filters.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light small text-muted">
                  <tr>
                    <th>Dish</th>
                    <th>Customer</th>
                    <th>Rating</th>
                    <th>Review Comment</th>
                    <th>Date</th>
                    <th className="text-end">Moderate</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReviews.map((rev) => (
                    <tr key={rev.id}>
                      <td className="fw-semibold text-dark">
                        {rev.food_name || `Dish #${rev.food_id}`}
                      </td>
                      <td>
                        <span className="fw-medium text-secondary">
                          {rev.user_name || `User #${rev.user_id}`}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex text-warning gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <i
                              key={s}
                              className={`bi ${
                                s <= rev.rating ? 'bi-star-fill' : 'bi-star text-muted'
                              } small`}
                            ></i>
                          ))}
                        </div>
                      </td>
                      <td className="text-dark small" style={{ maxWidth: '350px' }}>
                        {rev.comment ? `"${rev.comment}"` : <span className="text-muted italic">No written comment</span>}
                      </td>
                      <td className="text-muted small">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </td>
                      <td className="text-end">
                        <button
                          onClick={() => setDeleteTarget(rev)}
                          className="btn btn-sm btn-outline-danger rounded-pill px-3"
                          title="Remove Review"
                        >
                          <i className="bi bi-trash me-1"></i> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Delete Confirmation */}
        <ConfirmDialog
          show={!!deleteTarget}
          title="Moderate Customer Review"
          message={`Are you sure you want to delete this ${deleteTarget?.rating}-star review for '${deleteTarget?.food_name}'?`}
          confirmLabel={deleting ? 'Deleting...' : 'Delete Review'}
          confirmVariant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </div>
  );
}
