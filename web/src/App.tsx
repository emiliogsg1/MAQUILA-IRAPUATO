import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsPage } from './pages/ClientsPage';
import { OrdersPage } from './pages/OrdersPage';
import { NewOrderPage } from './pages/NewOrderPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { PricesPage } from './pages/PricesPage';
import { AccountPage } from './pages/AccountPage';
import { ClientAccountPage } from './pages/ClientAccountPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { ImportPage } from './pages/ImportPage';
import { ProfilePage } from './pages/ProfilePage';

function Protected({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-ink/50">Cargando…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'CLIENT') return <Navigate to="/mis-ordenes" replace />;
  if (user.role === 'EMPLOYEE') return <Navigate to="/ordenes" replace />;
  return <Navigate to="/dashboard" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<HomeRedirect />} />

        <Route
          path="dashboard"
          element={
            <Protected roles={['OWNER']}>
              <DashboardPage />
            </Protected>
          }
        />
        <Route
          path="clientes"
          element={
            <Protected roles={['OWNER']}>
              <ClientsPage />
            </Protected>
          }
        />
        <Route
          path="precios"
          element={
            <Protected roles={['OWNER', 'EMPLOYEE']}>
              <PricesPage />
            </Protected>
          }
        />
        <Route
          path="cuenta"
          element={
            <Protected roles={['OWNER']}>
              <AccountPage />
            </Protected>
          }
        />
        <Route
          path="incidencias"
          element={
            <Protected roles={['OWNER', 'EMPLOYEE']}>
              <IncidentsPage />
            </Protected>
          }
        />
        <Route
          path="importar"
          element={
            <Protected roles={['OWNER']}>
              <ImportPage />
            </Protected>
          }
        />
        <Route
          path="ordenes"
          element={
            <Protected roles={['OWNER', 'EMPLOYEE']}>
              <OrdersPage />
            </Protected>
          }
        />
        <Route
          path="ordenes/nueva"
          element={
            <Protected roles={['OWNER', 'EMPLOYEE']}>
              <NewOrderPage />
            </Protected>
          }
        />
        <Route
          path="ordenes/:id"
          element={
            <Protected roles={['OWNER', 'EMPLOYEE']}>
              <OrderDetailPage />
            </Protected>
          }
        />
        <Route
          path="mis-ordenes"
          element={
            <Protected roles={['CLIENT']}>
              <OrdersPage />
            </Protected>
          }
        />
        <Route
          path="mis-ordenes/:id"
          element={
            <Protected roles={['CLIENT']}>
              <OrderDetailPage />
            </Protected>
          }
        />
        <Route
          path="mi-cuenta"
          element={
            <Protected roles={['CLIENT']}>
              <ClientAccountPage />
            </Protected>
          }
        />
        <Route path="perfil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
