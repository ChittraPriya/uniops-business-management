export const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  BUSINESS_ADMIN: 'BUSINESS_ADMIN',
  SALES_EXECUTIVE: 'SALES_EXECUTIVE',
  INVENTORY_MANAGER: 'INVENTORY_MANAGER',
  LOGISTICS_MANAGER: 'LOGISTICS_MANAGER',
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.BUSINESS_ADMIN]: 'Business Admin',
  [ROLES.SALES_EXECUTIVE]: 'Sales Executive',
  [ROLES.INVENTORY_MANAGER]: 'Inventory Manager',
  [ROLES.LOGISTICS_MANAGER]: 'Logistics Manager',
});

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || role || 'User';
}

export function isSuperAdmin(user) {
  return user?.role === ROLES.SUPER_ADMIN;
}

export function hasAnyRole(user, roles = []) {
  if (!user?.role) return false;
  if (!roles || roles.length === 0) return true;
  return roles.includes(user.role);
}

const ROUTE_ACCESS = [
  { match: /^\/$/, roles: Object.values(ROLES) },
  { match: /^\/customers(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE] },
  { match: /^\/products(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER, ROLES.SALES_EXECUTIVE] },
  { match: /^\/inventory(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER] },
  { match: /^\/sales-orders(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER] },
  { match: /^\/invoices(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE] },
  { match: /^\/dispatch(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.LOGISTICS_MANAGER] },
  { match: /^\/team(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN] },
  { match: /^\/settings(\/.*)?$/, roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN] },
];

export function canAccessPath(user, pathname) {
  if (!user?.role) return false;
  const rule = ROUTE_ACCESS.find((r) => r.match.test(pathname));
  if (!rule) return true; // unknown routes fall through to router
  return rule.roles.includes(user.role);
}

export function getDefaultRouteForRole(role) {
  switch (role) {
    case ROLES.LOGISTICS_MANAGER:
      return '/dispatch';
    case ROLES.INVENTORY_MANAGER:
      return '/inventory';
    default:
      return '/';
  }
}

export const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: 'LayoutDashboard', end: true, roles: Object.values(ROLES) },
  { label: 'Sales Orders', to: '/sales-orders', icon: 'ClipboardList', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE, ROLES.INVENTORY_MANAGER, ROLES.LOGISTICS_MANAGER] },
  { label: 'Dispatch & Delivery', to: '/dispatch', icon: 'Truck', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.LOGISTICS_MANAGER] },
  { label: 'Customers', to: '/customers', icon: 'Users', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE] },
  { label: 'Products', to: '/products', icon: 'Package', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER, ROLES.SALES_EXECUTIVE] },
  { label: 'Inventory', to: '/inventory', icon: 'Warehouse', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER] },
  { label: 'Invoices', to: '/invoices', icon: 'FileText', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.SALES_EXECUTIVE] },
  { label: 'Team & Roles', to: '/team', icon: 'UserCog', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN] },
  { label: 'Settings', to: '/settings', icon: 'Settings', roles: [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN] },
];
