import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import StatusBadge from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsData, ordersData] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getOrders({ page: 1, limit: 5 }),
      ]);

      setStats(statsData);
      setRecentOrders(ordersData?.items || (Array.isArray(ordersData) ? ordersData : []));
    } catch (err) {
      setError(err?.message || 'Failed to load administrative dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div className="admin-dashboard-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Kitchen & Operations Dashboard
            </h1>
            <p className="text-muted small mb-0">Real-time metrics, live sales and delivery fulfillment</p>
          </div>
          <button
            onClick={fetchDashboardData}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> Refresh Metrics
          </button>
        </div>

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {loading ? (
          <Loading message="Loading dashboard statistics..." />
        ) : (
          <>
            {/* KPI Metric Cards Grid */}
            <div className="row g-3 mb-4">
              {/* Total Revenue */}
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-muted small fw-semibold">Total Revenue</span>
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center text-white"
                      style={{ width: '42px', height: '42px', backgroundColor: '#2b1810' }}
                    >
                      <i className="bi bi-currency-rupee fs-5"></i>
                    </div>
                  </div>
                  <h3 className="fw-bold text-dark mb-1">
                    ₹{Number(stats?.total_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </h3>
                  <div className="small text-success">
                    <i className="bi bi-check2-circle me-1"></i> From completed payments
                  </div>
                </div>
              </div>

              {/* Total Orders */}
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-muted small fw-semibold">Total Orders</span>
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center text-white"
                      style={{ width: '42px', height: '42px', backgroundColor: '#b33919' }}
                    >
                      <i className="bi bi-receipt fs-5"></i>
                    </div>
                  </div>
                  <h3 className="fw-bold text-dark mb-1">{stats?.total_orders || 0}</h3>
                  <div className="small text-muted">Lifetime restaurant orders</div>
                </div>
              </div>

              {/* Pending / Active Orders */}
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-muted small fw-semibold">Active Kitchen Orders</span>
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center text-white"
                      style={{ width: '42px', height: '42px', backgroundColor: '#d95328' }}
                    >
                      <i className="bi bi-fire fs-5"></i>
                    </div>
                  </div>
                  <h3 className="fw-bold text-dark mb-1">{stats?.pending_orders || 0}</h3>
                  <div className="small text-warning fw-medium">
                    <i className="bi bi-hourglass-split me-1"></i> Pending / Preparing
                  </div>
                </div>
              </div>

              {/* Unassigned Ready Orders / Delivery Alert */}
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-muted small fw-semibold">Unassigned Ready Orders</span>
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center text-white"
                      style={{
                        width: '42px',
                        height: '42px',
                        backgroundColor: (stats?.unassigned_ready_orders || 0) > 0 ? '#dc3545' : '#198754',
                      }}
                    >
                      <i className="bi bi-bicycle fs-5"></i>
                    </div>
                  </div>
                  <h3 className="fw-bold text-dark mb-1">{stats?.unassigned_ready_orders || 0}</h3>
                  {(stats?.unassigned_ready_orders || 0) > 0 ? (
                    <Link to="/admin/delivery" className="small text-danger fw-semibold text-decoration-none">
                      <i className="bi bi-exclamation-triangle-fill me-1"></i> Needs Delivery Partner!
                    </Link>
                  ) : (
                    <div className="small text-success">
                      <i className="bi bi-check2 me-1"></i> All ready orders assigned
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Delivery Staff & User Breakdown */}
            <div className="row g-3 mb-4">
              <div className="col-md-6 col-lg-3">
                <div className="p-3 bg-white rounded-3 shadow-sm border d-flex align-items-center gap-3">
                  <div className="badge bg-light text-primary p-2 fs-5 rounded-3">
                    <i className="bi bi-people-fill"></i>
                  </div>
                  <div>
                    <div className="small text-muted">Customers</div>
                    <div className="fw-bold fs-5 text-dark">{stats?.total_customers || 0}</div>
                  </div>
                </div>
              </div>

              <div className="col-md-6 col-lg-3">
                <div className="p-3 bg-white rounded-3 shadow-sm border d-flex align-items-center gap-3">
                  <div className="badge bg-light text-success p-2 fs-5 rounded-3">
                    <i className="bi bi-bicycle"></i>
                  </div>
                  <div>
                    <div className="small text-muted">Active Delivery Boys</div>
                    <div className="fw-bold fs-5 text-dark">
                      {stats?.active_delivery_boys || 0} / {stats?.total_delivery_boys || 0} Online
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-md-6 col-lg-3">
                <div className="p-3 bg-white rounded-3 shadow-sm border d-flex align-items-center gap-3">
                  <div className="badge bg-light text-warning p-2 fs-5 rounded-3">
                    <i className="bi bi-egg-fried"></i>
                  </div>
                  <div>
                    <div className="small text-muted">Restaurant Operations</div>
                    <div className="fw-bold fs-5 text-dark">Surat Single Kitchen</div>
                  </div>
                </div>
              </div>

              <div className="col-md-6 col-lg-3">
                <div className="p-3 bg-white rounded-3 shadow-sm border d-flex align-items-center gap-3">
                  <div className="badge bg-light text-info p-2 fs-5 rounded-3">
                    <i className="bi bi-geo-alt-fill"></i>
                  </div>
                  <div>
                    <div className="small text-muted">Service Territory</div>
                    <div className="fw-bold fs-5 text-dark">Surat (395xxx)</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions & Recent Orders */}
            <div className="row g-4">
              {/* Recent Orders Table */}
              <div className="col-lg-8">
                <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold text-dark mb-0">Recent Kitchen Orders</h5>
                    <Link to="/admin/orders" className="btn btn-outline-primary btn-sm rounded-pill px-3">
                      View All Orders <i className="bi bi-arrow-right ms-1"></i>
                    </Link>
                  </div>

                  {recentOrders.length === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-2"></i>
                      <p className="mt-2 mb-0 small">No recent orders found.</p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0">
                        <thead className="table-light small text-muted">
                          <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Status</th>
                            <th>Amount</th>
                            <th>Delivery</th>
                            <th className="text-end">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentOrders.map((ord) => (
                            <tr key={ord.id}>
                              <td className="fw-bold text-dark">#{ord.id}</td>
                              <td>
                                <div className="fw-medium text-dark">{ord.user?.name || `User #${ord.user_id}`}</div>
                                <div className="text-muted small" style={{ fontSize: '0.75rem' }}>
                                  {new Date(ord.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </td>
                              <td>
                                <StatusBadge status={ord.status} type="order" />
                              </td>
                              <td className="fw-semibold text-dark">₹{Number(ord.total_amount).toFixed(2)}</td>
                              <td>
                                {ord.delivery ? (
                                  <StatusBadge status={ord.delivery.delivery_status} type="delivery" />
                                ) : (
                                  <span className="badge bg-light text-secondary border">Unassigned</span>
                                )}
                              </td>
                              <td className="text-end">
                                <Link
                                  to={`/admin/orders?orderId=${ord.id}`}
                                  className="btn btn-sm btn-light border rounded-pill px-2"
                                  title="Manage Order"
                                >
                                  <i className="bi bi-eye"></i>
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Fast Operations Column */}
              <div className="col-lg-4">
                <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                  <h5 className="fw-bold text-dark mb-3">Quick Actions</h5>
                  <div className="d-flex flex-column gap-3">
                    <Link
                      to="/admin/foods"
                      className="p-3 bg-light rounded-3 text-decoration-none d-flex align-items-center justify-content-between hover-shadow transition-all"
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div className="badge bg-primary text-white p-2 rounded-3 fs-5">
                          <i className="bi bi-egg-fried"></i>
                        </div>
                        <div>
                          <div className="fw-bold text-dark">Menu & Dishes</div>
                          <div className="small text-muted">Add dishes, set prices, toggle availability</div>
                        </div>
                      </div>
                      <i className="bi bi-chevron-right text-muted"></i>
                    </Link>

                    <Link
                      to="/admin/categories"
                      className="p-3 bg-light rounded-3 text-decoration-none d-flex align-items-center justify-content-between hover-shadow transition-all"
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div className="badge bg-secondary text-white p-2 rounded-3 fs-5">
                          <i className="bi bi-grid"></i>
                        </div>
                        <div>
                          <div className="fw-bold text-dark">Categories</div>
                          <div className="small text-muted">Organize your culinary sections</div>
                        </div>
                      </div>
                      <i className="bi bi-chevron-right text-muted"></i>
                    </Link>

                    <Link
                      to="/admin/delivery"
                      className="p-3 bg-light rounded-3 text-decoration-none d-flex align-items-center justify-content-between hover-shadow transition-all"
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div className="badge bg-danger text-white p-2 rounded-3 fs-5">
                          <i className="bi bi-bicycle"></i>
                        </div>
                        <div>
                          <div className="fw-bold text-dark">Auto Delivery Monitor</div>
                          <div className="small text-muted">Watch automatic assignments & retries</div>
                        </div>
                      </div>
                      <i className="bi bi-chevron-right text-muted"></i>
                    </Link>

                    <Link
                      to="/admin/users"
                      className="p-3 bg-light rounded-3 text-decoration-none d-flex align-items-center justify-content-between hover-shadow transition-all"
                    >
                      <div className="d-flex align-items-center gap-3">
                        <div className="badge bg-dark text-white p-2 rounded-3 fs-5">
                          <i className="bi bi-people"></i>
                        </div>
                        <div>
                          <div className="fw-bold text-dark">Staff & Users</div>
                          <div className="small text-muted">Manage roles and account permissions</div>
                        </div>
                      </div>
                      <i className="bi bi-chevron-right text-muted"></i>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
