import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { OperationsProvider } from './context/OperationsContext';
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

export default function App() {
  return (
    <OperationsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/products" element={<Products />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/sales-orders" element={<SalesOrders />} />
            <Route path="/sales-orders/:id" element={<OrderDetail />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/dispatch" element={<Dispatch />} />
            <Route path="/team" element={<TeamRoles />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </OperationsProvider>
  );
}
