import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

import About from '../pages/customer/About';
import Contact from '../pages/customer/Contact';

// Customer Pages
import Home from '../pages/customer/Home';
import Menu from '../pages/customer/Menu';
import FoodDetails from '../pages/customer/FoodDetails';
import Cart from '../pages/customer/Cart';
import Checkout from '../pages/customer/Checkout';
import Orders from '../pages/customer/Orders';
import OrderDetails from '../pages/customer/OrderDetails';
import Profile from '../pages/customer/Profile';
import Reviews from '../pages/customer/Reviews';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import VerifyOtp from '../pages/auth/VerifyOtp';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminOrders from '../pages/admin/AdminOrders';
import AdminFoods from '../pages/admin/AdminFoods';
import AdminCategories from '../pages/admin/AdminCategories';
import AdminDeliveryMonitor from '../pages/admin/AdminDeliveryMonitor';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminReports from '../pages/admin/AdminReports';
import AdminReviews from '../pages/admin/AdminReviews';
import AdminSettings from '../pages/admin/AdminSettings';

// Delivery Boy Pages
import DeliveryDashboard from '../pages/delivery/DeliveryDashboard';
import DeliveryHistory from '../pages/delivery/DeliveryHistory';
import DeliveryProfile from '../pages/delivery/DeliveryProfile';
import DeliveryEarnings from '../pages/delivery/DeliveryEarnings';
import DeliveryRouteNav from '../pages/delivery/DeliveryRouteNav';
import DeliveryGuidelines from '../pages/delivery/DeliveryGuidelines';

// Not Found
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Home />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/food/:id" element={<FoodDetails />} />

      {/* Auth Pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected Customer Routes */}
      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <Cart />
          </ProtectedRoute>
        }
      />
      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['user']}>
              <Checkout />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['user']}>
              <Orders />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ProtectedRoute>
            <OrderDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reviews"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['user']}>
              <Reviews />
            </RoleRoute>
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminOrders />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/foods"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminFoods />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminCategories />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/delivery"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminDeliveryMonitor />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminUsers />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminReports />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reviews"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminReviews />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <AdminSettings />
            </RoleRoute>
          </ProtectedRoute>
        }
      />

      {/* Protected Delivery Boy Routes */}
      <Route
        path="/delivery"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['delivery_boy']}>
              <DeliveryDashboard />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/delivery/history"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['delivery_boy']}>
              <DeliveryHistory />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/delivery/earnings"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['delivery_boy']}>
              <DeliveryEarnings />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/delivery/navigator"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['delivery_boy']}>
              <DeliveryRouteNav />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/delivery/guidelines"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['delivery_boy']}>
              <DeliveryGuidelines />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/delivery/profile"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['delivery_boy']}>
              <DeliveryProfile />
            </RoleRoute>
          </ProtectedRoute>
        }
      />

      {/* 404 Catch-All */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
