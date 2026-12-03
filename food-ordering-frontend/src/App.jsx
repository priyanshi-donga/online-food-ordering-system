import { BrowserRouter, useLocation, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AppRoutes from './routes/AppRoutes';

function FloatingCartBar() {
  const { cartCount, cartTotal } = useCart();
  const { role } = useAuth();
  const location = useLocation();

  const showOnPaths = ['/', '/menu'];
  if (!showOnPaths.includes(location.pathname) || cartCount <= 0 || (role && role !== 'user')) {
    return null;
  }

  return (
    <div
      className="position-fixed bottom-0 start-50 translate-middle-x mb-3 px-3 w-100"
      style={{ maxWidth: '580px', zIndex: 1040 }}
    >
      <div
        className="d-flex align-items-center justify-content-between rounded-pill shadow-lg px-4 py-3 text-white"
        style={{ background: 'linear-gradient(135deg, #d84315 0%, #f59e0b 100%)' }}
      >
        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-white text-dark rounded-circle p-2 fw-bold">
            {cartCount}
          </span>
          <div>
            <div className="fw-bold small lh-1">
              {cartCount} {cartCount === 1 ? 'Dish' : 'Dishes'} in Cart
            </div>
            <div className="small opacity-90">Subtotal: ₹{Number(cartTotal).toFixed(2)}</div>
          </div>
        </div>
        <Link to="/cart" className="btn btn-light btn-sm rounded-pill px-3 py-2 fw-bold text-dark shadow-sm">
          View Cart <i className="bi bi-arrow-right ms-1" />
        </Link>
      </div>
    </div>
  );
}

function AppLayout() {
  const location = useLocation();
  const isPortalRoute =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/delivery');

  return (
    <div className="d-flex flex-column min-vh-100">
      {!isPortalRoute && <Navbar />}
      <main className="flex-grow-1">
        <AppRoutes />
      </main>
      <FloatingCartBar />
      {!isPortalRoute && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppLayout />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
