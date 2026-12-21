import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  HelpCircle,
  LogOut,
  Menu,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import Avatar from '../ui/Avatar';
import Modal from '../ui/Modal';

export default function Header({ onMenuOpen }) {
  const navigate = useNavigate();
  const { user, globalSearch, setGlobalSearch, signOut, products, invoices } = useOperations();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const lowStockCount = products.filter((p) => p.stockCases <= p.reorderPoint).length;
  const overdueInvoices = invoices.filter((inv) => inv.status === 'Overdue').length;

  const alerts = [
    ...(overdueInvoices > 0
      ? [
          {
            id: 'a-inv',
            title: `${overdueInvoices} overdue invoice${overdueInvoices > 1 ? 's' : ''}`,
            detail: 'Review receivable follow-ups in Invoices.',
            path: '/invoices',
          },
        ]
      : []),
    ...(lowStockCount > 0
      ? [
          {
            id: 'a-stock',
            title: `${lowStockCount} SKUs at or below reorder level`,
            detail: 'Replenish stock inside Inventory.',
            path: '/inventory',
          },
        ]
      : []),
    {
      id: 'a-disp',
      title: '4 regional routes scheduled today',
      detail: 'Central Depot departures start at 8:00 AM.',
      path: '/dispatch',
    },
  ];

  useEffect(() => {
    function handleOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSignOut = () => {
    setProfileOpen(false);
    signOut();
    navigate('/login');
  };

  return (
    <>
      <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8E6] bg-white px-4 lg:px-7">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuOpen}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E2E8E6] text-[#253746] hover:bg-[#F3F6F5] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (globalSearch.trim()) navigate('/sales-orders');
          }}
          className="relative flex-1 max-w-[440px]"
        >
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search orders, customers, SKUs..."
            aria-label="Search orders, customers, SKUs"
            className="h-10 w-full rounded-lg border border-[#DCE3E1] bg-[#F6F8F7] pr-16 pl-4 text-[13.5px] text-[#253746] placeholder-[#82929E] transition-colors focus:border-[#123E3A] focus:bg-white focus:outline-none"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-9 -translate-y-1/2 cursor-pointer p-1 text-[#82929E] hover:text-[#253746]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Run search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1 text-[#5A6B78] hover:text-[#123E3A]"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label="Open alerts"
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#253746] transition-colors hover:bg-[#F3F6F5] focus-visible:outline-2 focus-visible:outline-[#123E3A]"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.9} />
              {(lowStockCount > 0 || overdueInvoices > 0) && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#E87524] ring-2 ring-white" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-[#E2E8E6] px-4 py-3">
                  <span className="text-[13px] font-semibold text-[#253746]">Operational Alerts</span>
                  <span className="text-[12px] text-[#5A6B78] tabular-nums">{alerts.length} items</span>
                </div>
                <div className="divide-y divide-[#EEF2F1]">
                  {alerts.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(alert.path);
                      }}
                      className="block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-[#F3F6F5]"
                    >
                      <p className="text-[13px] font-semibold text-[#253746]">{alert.title}</p>
                      <p className="mt-0.5 text-[12px] text-[#5A6B78]">{alert.detail}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Open platform guide"
            className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#253746] transition-colors hover:bg-[#F3F6F5] focus-visible:outline-2 focus-visible:outline-[#123E3A] sm:flex"
          >
            <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </button>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg py-1 pr-1.5 pl-1 transition-colors hover:bg-[#F3F6F5] focus-visible:outline-2 focus-visible:outline-[#123E3A]"
            >
              <Avatar src={user.avatar} name={user.name} size="md" />
              <div className="hidden text-left leading-tight sm:block">
                <p className="text-[13px] font-semibold text-[#253746]">{user.name}</p>
                <p className="text-[11px] text-[#5A6B78]">{user.role}</p>
              </div>
              <ChevronDown className="hidden h-4 w-4 text-[#5A6B78] sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-lg">
                <div className="border-b border-[#E2E8E6] px-4 py-3">
                  <p className="truncate text-[13px] font-semibold text-[#253746]">{user.name}</p>
                  <p className="truncate text-[12px] text-[#5A6B78]">{user.email}</p>
                </div>
                <div className="p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[#253746] hover:bg-[#F3F6F5]"
                  >
                    <Settings className="h-4 w-4 text-[#5A6B78]" />
                    <span>Workspace Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[#B9382C] hover:bg-[#FCEAEA]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="UniOps Frontend Guide"
        subtitle="Unified Business Operations Platform — Preview Environment"
      >
        <div className="space-y-4 text-[13.5px] leading-relaxed text-[#253746]">
          <p>
            This workspace provides the complete React frontend for FMCG wholesale and
            distribution workflows. All interactive changes currently update local browser
            preview state so you can evaluate screens before connecting an Express/MongoDB API.
          </p>
          <div className="rounded-xl border border-[#E2E8E6] bg-[#F3F6F5] p-4">
            <p className="text-[12px] font-semibold text-[#123E3A]">Backend Integration Ready</p>
            <p className="mt-1 text-[13px] text-[#5A6B78]">
              Set <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] text-[#253746]">VITE_API_BASE_URL</code> in
              your <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] text-[#253746]">.env</code> file
              and configure endpoints in <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] text-[#253746]">src/services/api.js</code>.
              Test connectivity anytime under <strong>Settings → API Integration</strong>.
            </p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49]"
            >
              Got it
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
