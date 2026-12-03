import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import AdminNav from '../../components/AdminNav';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';

export default function AdminReports() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState('all'); // all, today, week, month

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [statsRes, ordersRes] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getOrders({ size: 100 }),
      ]);
      setStats(statsRes);
      setOrders(ordersRes?.items || (Array.isArray(ordersRes) ? ordersRes : []));
    } catch (err) {
      setError(err?.message || 'Failed to load report analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter orders by dateRange
  const now = new Date();
  const filteredOrders = orders.filter((o) => {
    if (dateRange === 'all') return true;
    const ordDate = new Date(o.created_at);
    if (dateRange === 'today') {
      return ordDate.toDateString() === now.toDateString();
    }
    if (dateRange === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(now.getDate() - 7);
      return ordDate >= weekAgo;
    }
    if (dateRange === 'month') {
      return (
        ordDate.getMonth() === now.getMonth() &&
        ordDate.getFullYear() === now.getFullYear()
      );
    }
    return true;
  });

  // Calculate KPIs
  const totalSales = filteredOrders
    .filter((o) => o.payment?.payment_status === 'Success' || o.status === 'Delivered')
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const deliveredCount = filteredOrders.filter((o) => o.status === 'Delivered').length;
  const cancelledCount = filteredOrders.filter((o) => o.status === 'Cancelled').length;
  const inProgressCount = filteredOrders.filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.status)
  ).length;

  const aov = deliveredCount > 0 ? totalSales / deliveredCount : 0;

  // Payment Breakdown
  const codCount = filteredOrders.filter((o) => o.payment?.payment_method === 'COD').length;
  const onlineCount = filteredOrders.filter((o) => o.payment?.payment_method !== 'COD').length;
  const totalPaymentOrders = filteredOrders.length || 1;
  const codPct = Math.round((codCount / totalPaymentOrders) * 100);
  const onlinePct = Math.round((onlineCount / totalPaymentOrders) * 100);

  // Top Selling Dishes
  const dishCounts = {};
  filteredOrders.forEach((o) => {
    o.order_items?.forEach((item) => {
      const name = item.food_name || `Dish #${item.food_id}`;
      if (!dishCounts[name]) {
        dishCounts[name] = { name, count: 0, revenue: 0 };
      }
      dishCounts[name].count += item.quantity;
      dishCounts[name].revenue += Number(item.price * item.quantity);
    });
  });

  const topDishes = Object.values(dishCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="admin-reports-page bg-light min-vh-100 pb-5">
      <AdminNav />

      <div className="container">
        {/* Header Title & Date Range Filter */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <h1 className="h3 mb-1 text-dark fw-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              Sales Reports & Culinary Analytics
            </h1>
            <p className="text-muted small mb-0">Financial metrics, dish performance, and order fulfillment breakdown</p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <div className="btn-group shadow-sm bg-white rounded-pill p-1 border">
              {[
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'Last 7 Days' },
                { id: 'month', label: 'This Month' },
              ].map((t) => (
                <button
                  key={t.id}
                  className={`btn btn-sm rounded-pill px-3 py-1 ${
                    dateRange === t.id ? 'btn-primary text-white' : 'btn-light border-0 text-secondary'
                  }`}
                  onClick={() => setDateRange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              onClick={handlePrint}
              className="btn btn-outline-secondary btn-sm rounded-pill px-3 bg-white"
            >
              <i className="bi bi-printer me-1"></i> Print / Export
            </button>
          </div>
        </div>

        <ErrorMessage message={error} onClose={() => setError(null)} />

        {loading ? (
          <Loading message="Generating analytics reports..." />
        ) : (
          <>
            {/* KPI Cards */}
            <div className="row g-3 mb-4">
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Filtered Revenue</span>
                  <h3 className="fw-bold text-dark mb-1 mt-2">
                    ₹{totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </h3>
                  <div className="small text-success">
                    <i className="bi bi-check2-circle me-1"></i> Delivered orders
                  </div>
                </div>
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Average Order Value (AOV)</span>
                  <h3 className="fw-bold text-dark mb-1 mt-2">
                    ₹{aov.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h3>
                  <div className="small text-muted">Per fulfilled customer ticket</div>
                </div>
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Delivered Orders</span>
                  <h3 className="fw-bold text-success mb-1 mt-2">{deliveredCount}</h3>
                  <div className="small text-muted">
                    {filteredOrders.length > 0
                      ? `${Math.round((deliveredCount / filteredOrders.length) * 100)}% completion rate`
                      : 'No orders yet'}
                  </div>
                </div>
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                  <span className="text-muted small fw-semibold">Active In Kitchen</span>
                  <h3 className="fw-bold text-warning mb-1 mt-2">{inProgressCount}</h3>
                  <div className="small text-secondary">
                    {cancelledCount} cancelled orders ({filteredOrders.length > 0 ? Math.round((cancelledCount / filteredOrders.length) * 100) : 0}%)
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Breakdown Columns */}
            <div className="row g-4 mb-4">
              {/* Payment Methods Breakdown */}
              <div className="col-lg-6">
                <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                  <h5 className="fw-bold text-dark mb-3">
                    <i className="bi bi-wallet2 me-2 text-primary"></i>
                    Payment Methods Distribution
                  </h5>
                  <p className="text-muted small mb-4">
                    Customer preferred payment modes for Surat home deliveries.
                  </p>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-1 small fw-semibold">
                      <span>Cash on Delivery (COD)</span>
                      <span>{codCount} Orders ({codPct}%)</span>
                    </div>
                    <div className="progress" style={{ height: '10px' }}>
                      <div
                        className="progress-bar bg-warning"
                        role="progressbar"
                        style={{ width: `${codPct}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-1 small fw-semibold">
                      <span>Online / Digital Gateway</span>
                      <span>{onlineCount} Orders ({onlinePct}%)</span>
                    </div>
                    <div className="progress" style={{ height: '10px' }}>
                      <div
                        className="progress-bar bg-success"
                        role="progressbar"
                        style={{ width: `${onlinePct}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="p-3 bg-light rounded-3 small text-secondary">
                    <i className="bi bi-info-circle me-1 text-primary"></i>
                    Surat Rasoi collects exact cash on delivery for COD orders. Digital payment gateways (Razorpay/UPI) are active when configured in backend.
                  </div>
                </div>
              </div>

              {/* Order Status Distribution */}
              <div className="col-lg-6">
                <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100">
                  <h5 className="fw-bold text-dark mb-3">
                    <i className="bi bi-pie-chart me-2 text-primary"></i>
                    Order Fulfillment Pipeline
                  </h5>
                  <p className="text-muted small mb-4">Status distribution across the selected time period.</p>

                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex justify-content-between align-items-center p-2 rounded-3 bg-light">
                      <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-success rounded-circle p-1"> </span>
                        <span className="small fw-semibold text-dark">Delivered</span>
                      </div>
                      <span className="fw-bold text-success">{deliveredCount}</span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center p-2 rounded-3 bg-light">
                      <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-warning rounded-circle p-1"> </span>
                        <span className="small fw-semibold text-dark">In Kitchen / Dispatched</span>
                      </div>
                      <span className="fw-bold text-warning">{inProgressCount}</span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center p-2 rounded-3 bg-light">
                      <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-danger rounded-circle p-1"> </span>
                        <span className="small fw-semibold text-dark">Cancelled</span>
                      </div>
                      <span className="fw-bold text-danger">{cancelledCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Selling Dishes Table */}
            <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
              <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                <h5 className="fw-bold text-dark mb-0">
                  <i className="bi bi-trophy-fill me-2 text-warning"></i>
                  Top-Selling Dishes
                </h5>
                <span className="badge bg-light text-dark rounded-pill px-3 py-1">
                  Ranked by volume
                </span>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light small text-muted">
                    <tr>
                      <th>Rank</th>
                      <th>Dish Name</th>
                      <th>Total Portions Sold</th>
                      <th>Total Gross Revenue</th>
                      <th>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topDishes.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4 text-muted small">
                          No dish sales data available for this range.
                        </td>
                      </tr>
                    ) : (
                      topDishes.map((dish, idx) => (
                        <tr key={dish.name}>
                          <td className="fw-bold text-primary">#{idx + 1}</td>
                          <td className="fw-semibold text-dark">{dish.name}</td>
                          <td>
                            <span className="badge bg-light text-dark border px-3 py-1">
                              {dish.count} ordered
                            </span>
                          </td>
                          <td className="fw-bold text-dark">₹{dish.revenue.toFixed(2)}</td>
                          <td>
                            <div className="progress" style={{ height: '6px', width: '120px' }}>
                              <div
                                className="progress-bar bg-primary"
                                style={{
                                  width: `${totalSales > 0 ? Math.round((dish.revenue / totalSales) * 100) : 0}%`,
                                }}
                              ></div>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
