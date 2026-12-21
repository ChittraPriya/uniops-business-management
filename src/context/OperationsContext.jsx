import { createContext, useContext, useMemo, useState } from 'react';
import {
  CURRENT_USER,
  INITIAL_CUSTOMERS,
  INITIAL_DRIVERS,
  INITIAL_INVOICES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_ROLE_PERMISSIONS,
  INITIAL_TEAM,
} from '../data/mockOperations';

const OperationsContext = createContext(null);

export function OperationsProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = window.localStorage.getItem('uniops_preview_user');
    if (!saved) return CURRENT_USER;
    const parsed = JSON.parse(saved);
    return parsed?.name === 'Ananya Rao' ? CURRENT_USER : parsed;
  });
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    // Default to true inside the interactive preview so the user lands directly on the dashboard
    const flag = window.localStorage.getItem('uniops_signed_out');
    return flag !== 'true';
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [drivers, setDrivers] = useState(INITIAL_DRIVERS);
  const [team, setTeam] = useState(INITIAL_TEAM);
  const [rolePermissions, setRolePermissions] = useState(INITIAL_ROLE_PERMISSIONS);
  const [toast, setToast] = useState(null);

  const notify = (message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  };

  const signInPreview = (email) => {
    const nextUser = {
      ...CURRENT_USER,
      email: email || CURRENT_USER.email,
    };
    setUser(nextUser);
    setIsAuthenticated(true);
    window.localStorage.removeItem('uniops_signed_out');
    window.localStorage.setItem('uniops_preview_user', JSON.stringify(nextUser));
    notify('Signed in to UniOps frontend preview');
  };

  const signOut = () => {
    setIsAuthenticated(false);
    window.localStorage.setItem('uniops_signed_out', 'true');
    window.localStorage.removeItem('uniops_auth_token');
  };

  const addOrder = (order) => {
    setOrders((prev) => [order, ...prev]);
    notify(`Sales order ${order.id} created`);
  };

  const updateOrderStatus = (orderId, status) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status } : order))
    );
    notify(`${orderId} marked as ${status}`);
  };

  const toggleOrderChecklist = (orderId, itemId) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              checklist: order.checklist.map((item) =>
                item.id === itemId ? { ...item, done: !item.done } : item
              ),
            }
          : order
      )
    );
  };

  const addOrderNote = (orderId, text) => {
    if (!text.trim()) return;
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              notes: [
                {
                  id: `n-${Date.now()}`,
                  author: user.name,
                  time: 'Just now',
                  text: text.trim(),
                },
                ...order.notes,
              ],
            }
          : order
      )
    );
    notify('Note added to order');
  };

  const addCustomer = (customer) => {
    setCustomers((prev) => [customer, ...prev]);
    notify(`Customer ${customer.name} added`);
  };

  const addProduct = (product) => {
    setProducts((prev) => [product, ...prev]);
    notify(`SKU ${product.sku} added to catalog`);
  };

  const adjustInventory = (productId, delta) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === productId
          ? { ...product, stockCases: Math.max(0, product.stockCases + delta) }
          : product
      )
    );
    notify('Inventory count updated');
  };

  const markInvoicePaid = (invoiceId) => {
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === invoiceId ? { ...inv, status: 'Paid' } : inv))
    );
    notify(`Invoice ${invoiceId} marked as Paid`);
  };

  const addDispatchStop = (driverId, stop) => {
    setDrivers((prev) =>
      prev.map((drv) =>
        drv.id === driverId ? { ...drv, stops: [...drv.stops, stop] } : drv
      )
    );
    notify(`Assigned ${stop.customer} to route`);
  };

  const optimizeDriverRoute = (driverId) => {
    setDrivers((prev) =>
      prev.map((drv) => {
        if (drv.id !== driverId) return drv;
        const sorted = [...drv.stops].sort((a, b) => a.x + a.y - (b.x + b.y));
        const rescheduled = sorted.map((stop, idx) => ({
          ...stop,
          startHour: 8.5 + idx * 2.1,
        }));
        return { ...drv, stops: rescheduled };
      })
    );
    notify('Route stops re-ordered by proximity');
  };

  const inviteMember = (member) => {
    setTeam((prev) => [...prev, member]);
    notify(`Invite prepared for ${member.email}`);
  };

  const toggleRolePermission = (roleName, permKey) => {
    setRolePermissions((prev) =>
      prev.map((entry) =>
        entry.role === roleName
          ? {
              ...entry,
              permissions: {
                ...entry.permissions,
                [permKey]: !entry.permissions[permKey],
              },
            }
          : entry
      )
    );
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      globalSearch,
      setGlobalSearch,
      customers,
      products,
      orders,
      invoices,
      drivers,
      team,
      rolePermissions,
      toast,
      dismissToast: () => setToast(null),
      notify,
      signInPreview,
      signOut,
      addOrder,
      updateOrderStatus,
      toggleOrderChecklist,
      addOrderNote,
      addCustomer,
      addProduct,
      adjustInventory,
      markInvoicePaid,
      addDispatchStop,
      optimizeDriverRoute,
      inviteMember,
      toggleRolePermission,
    }),
    [
      user,
      isAuthenticated,
      globalSearch,
      customers,
      products,
      orders,
      invoices,
      drivers,
      team,
      rolePermissions,
      toast,
    ]
  );

  return (
    <OperationsContext.Provider value={value}>
      {children}
    </OperationsContext.Provider>
  );
}

export function useOperations() {
  const ctx = useContext(OperationsContext);
  if (!ctx) {
    throw new Error('useOperations must be used within OperationsProvider');
  }
  return ctx;
}
