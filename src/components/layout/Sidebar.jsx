import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Package,
  Warehouse,
  ClipboardList,
  FileText,
  Truck,
  UserCog,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { canAccessPath } from '../../utils/permissions.js';

const ICONS = {
  LayoutDashboard,
  Users,
  Package,
  Warehouse,
  ClipboardList,
  FileText,
  Truck,
  UserCog,
  Settings,
};

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: 'LayoutDashboard', end: true },
  { label: 'Sales Orders', to: '/sales-orders', icon: 'ClipboardList' },
  { label: 'Dispatch & Delivery', to: '/dispatch', icon: 'Truck' },
  { label: 'Customers', to: '/customers', icon: 'Users' },
  { label: 'Products', to: '/products', icon: 'Package' },
  { label: 'Inventory', to: '/inventory', icon: 'Warehouse' },
  { label: 'Invoices', to: '/invoices', icon: 'FileText' },
  { label: 'Team & Roles', to: '/team', icon: 'UserCog' },
  { label: 'Settings', to: '/settings', icon: 'Settings' },
];

export function BrandMark({ light = true }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="28" height="28" rx="8" fill="#E87524" />
        <path
          d="M9.5 11.5L16 8L22.5 11.5V20.5L16 24L9.5 20.5V11.5Z"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 11.5L16 15L22.5 11.5M16 15V24"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display text-[20px] font-bold tracking-[-0.02em] whitespace-nowrap ${
          light ? 'text-white' : 'text-[#123E3A]'
        }`}
      >
        UniOps
      </span>
    </div>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, organization } = useAuth();
  const visibleItems = NAV_ITEMS.filter((item) => canAccessPath(user, item.to));
  const orgName =
    organization?.name ||
    (typeof user?.organizationId === 'object' ? user.organizationId?.name : null) ||
    (user?.role === 'SUPER_ADMIN' ? 'Platform Administration' : 'Organization');

  const navContent = (
    <div className="flex h-full flex-col bg-[#123E3A] text-white">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <NavLink to="/" onClick={onClose} className="focus-visible:outline-2 focus-visible:outline-[#E87524]">
          <BrandMark light />
        </NavLink>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="cursor-pointer rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3 pb-6" aria-label="Primary">
        {visibleItems.map(({ label, to, icon, end }) => {
          const Icon = ICONS[icon] || LayoutDashboard;
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E87524] ${
                  isActive
                    ? 'bg-[#E87524] text-white shadow-[0_1px_2px_rgba(0,0,0,0.18)]'
                    : 'text-white/82 hover:bg-[#19504B] hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
              <span className="truncate">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="truncate text-[12px] font-medium text-white/90">{orgName}</p>
        <p className="mt-0.5 text-[11px] text-white/60">FMCG Wholesale Operations</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[236px]">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0D2421]/50 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-[256px] max-w-[82vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
