import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from './hooks/useAuth.js';
import { Sidebar } from './components/Sidebar.jsx';
import { Skeleton } from './components/ui/Skeleton.jsx';

// Pages
import Login from './pages/Login.jsx';
import Overview from './pages/admin/Overview.jsx';
import Proxies from './pages/admin/Proxies.jsx';
import Vps from './pages/admin/Vps.jsx';
import Users from './pages/admin/Users.jsx';
import UserDetail from './pages/admin/UserDetail.jsx';
import Renewals from './pages/admin/Renewals.jsx';
import Dashboard from './pages/user/Dashboard.jsx';
import { useState, useEffect } from 'react';
import { getRenewals } from './api/admin.api.js';

// ── Protected Route ───────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-indigo))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.2" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  return children;
};

// ── Admin Layout ──────────────────────────────────────────────────────────────
const AdminLayout = ({ children }) => {
  const [pendingRenewals, setPendingRenewals] = useState(0);

  useEffect(() => {
    getRenewals().then(r => {
      setPendingRenewals(r.filter(x => x.status === 'pending').length);
    }).catch(() => {});
  }, []);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
      <div className="noise-overlay" />
      <div className="orb orb-blue" style={{ width: 500, height: 500, top: '-100px', left: '-50px', opacity: 0.5 }} />
      <div className="orb orb-indigo" style={{ width: 400, height: 400, bottom: '-80px', right: '-50px', opacity: 0.4, animationDelay: '-4s' }} />
      <Sidebar pendingRenewals={pendingRenewals} />
      <main style={{ flex: 1, overflowY: 'auto', position: 'relative', zIndex: 1 }}>
        {children}
      </main>
    </div>
  );
};

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public */}
        <Route path="/login" element={<Login />} />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout><Overview /></AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/proxies"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout><Proxies /></AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/vps"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout><Vps /></AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout><Users /></AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users/:id"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout><UserDetail /></AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/renewals"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout><Renewals /></AdminLayout>
            </ProtectedRoute>
          }
        />

        {/* User routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute requiredRole="user">
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* 404 */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AnimatePresence>
  );
}
