import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { OperationsProvider } from './context/OperationsContext';
import ProtectedRoute from './components/auth/ProtectedRoute.tsx';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import SalesOrders from './pages/SalesOrders';
import OrderDetail from './pages/OrderDetail';
import Invoices from './pages/Invoices';
import Dispatch from './pages/Dispatch';
import TeamRoles from './pages/TeamRoles';
import Settings from './pages/Settings';
import { ROLES } from './utils/permissions.js';

export default function App() {
  return (
    <AuthProvider>
      <OperationsProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<Dashboard />} />

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE]} />}>
                  <Route path="/customers" element={<Customers />} />
                </Route>

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER, ROLES.SALES_EXECUTIVE]} />}>
                  <Route path="/products" element={<Products />} />
                </Route>

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER]} />}>
                  <Route path="/inventory" element={<Inventory />} />
                </Route>

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER]} />}>
                  <Route path="/sales-orders" element={<SalesOrders />} />
                  <Route path="/sales-orders/:id" element={<OrderDetail />} />
                </Route>

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE]} />}>
                  <Route path="/invoices" element={<Invoices />} />
                </Route>

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.LOGISTICS_MANAGER]} />}>
                  <Route path="/dispatch" element={<Dispatch />} />
                </Route>

                <Route element={<ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN]} />}>
                  <Route path="/team" element={<TeamRoles />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </OperationsProvider>
    </AuthProvider>
  );
}
