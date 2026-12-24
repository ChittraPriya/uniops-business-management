import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, HelpCircle, LogOut, Menu, Search, Settings, X } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleLabel } from '../../utils/permissions.js';
import Avatar from '../ui/Avatar';
import Modal from '../ui/Modal';

export default function Header({ onMenuOpen }) {
  const navigate = useNavigate();
  const { user, globalSearch, setGlobalSearch } = useOperations();
  const { logout, organization } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const alerts = [
    { id: 'a-1', title: 'Dashboard is live', detail: 'Metrics are loaded from the backend API.', path: '/' },
    { id: 'a-2', title: 'Inventory alerts', detail: 'Check low-stock items in Inventory.', path: '/inventory' },
  ];

  useEffect(() => {
    function handleOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setProfileOpen(false);
    try { await logout(); } finally { navigate('/login', { replace: true }); setSigningOut(false); }
  };

  const roleLabel = getRoleLabel(user?.role);
  const orgLabel = organization?.name || (typeof user?.organizationId === 'object' ? user.organizationId?.name : null);

  return (
    <>
      <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8E6] bg-white px-4 lg:px-7">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onMenuOpen} aria-label="Open navigation menu" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E2E8E6] text-[#253746] hover:bg-[#F3F6F5] lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          {orgLabel && (
            <div className="hidden sm:block">
              <p className="text-[11px] font-semibold tracking-[0.04em] text-[#82929E] uppercase">Organization</p>
              <p className="max-w-[220px] truncate text-[13px] font-medium text-[#253746]">{orgLabel}</p>
            </div>
          )}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); if (globalSearch.trim()) navigate('/sales-orders'); }} className="relative max-w-[440px] flex-1">
          <input type="text" value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} placeholder="Search orders, customers, SKUs..." aria-label="Search" className="h-10 w-full rounded-lg border border-[#DCE3E1] bg-[#F6F8F7] pr-16 pl-4 text-[13.5px] text-[#253746] placeholder-[#82929E] transition-colors focus:border-[#123E3A] focus:bg-white focus:outline-none" />
          {globalSearch && <button type="button" onClick={() => setGlobalSearch('')} aria-label="Clear search" className="absolute top-1/2 right-9 -translate-y-1/2 cursor-pointer p-1 text-[#82929E] hover:text-[#253746]"><X className="h-3.5 w-3.5" /></button>}
          <button type="submit" aria-label="Run search" className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1 text-[#5A6B78] hover:text-[#123E3A]"><Search className="h-4 w-4" /></button>
        </form>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="relative" ref={notifRef}>
            <button type="button" onClick={() => { setNotifOpen((p) => !p); setProfileOpen(false); }} aria-label="Open alerts" className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#253746] transition-colors hover:bg-[#F3F6F5]">
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-[#E2E8E6] px-4 py-3">
                  <span className="text-[13px] font-semibold text-[#253746]">Notifications</span>
                </div>
                <div className="divide-y divide-[#EEF2F1]">
                  {alerts.map((alert) => (
                    <button key={alert.id} type="button" onClick={() => { setNotifOpen(false); navigate(alert.path); }} className="block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-[#F3F6F5]">
                      <p className="text-[13px] font-semibold text-[#253746]">{alert.title}</p>
                      <p className="mt-0.5 text-[12px] text-[#5A6B78]">{alert.detail}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button type="button" onClick={() => setHelpOpen(true)} aria-label="Open platform guide" className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#253746] transition-colors hover:bg-[#F3F6F5] sm:flex">
            <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </button>

          <div className="relative" ref={profileRef}>
            <button type="button" onClick={() => { setProfileOpen((p) => !p); setNotifOpen(false); }} className="flex cursor-pointer items-center gap-2.5 rounded-lg py-1 pr-1.5 pl-1 transition-colors hover:bg-[#F3F6F5]">
              <Avatar src={user?.avatar} name={user?.name || 'User'} size="md" />
              <div className="hidden text-left leading-tight sm:block">
                <p className="text-[13px] font-semibold text-[#253746]">{user?.name || 'User'}</p>
                <p className="text-[11px] text-[#5A6B78]">{roleLabel}</p>
              </div>
              <ChevronDown className="hidden h-4 w-4 text-[#5A6B78] sm:block" />
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-lg">
                <div className="border-b border-[#E2E8E6] px-4 py-3">
                  <p className="truncate text-[13px] font-semibold text-[#253746]">{user?.name || 'User'}</p>
                  <p className="truncate text-[12px] text-[#5A6B78]">{user?.email || ''}</p>
                  <p className="mt-1 text-[11px] font-medium text-[#123E3A]">{roleLabel}</p>
                </div>
                <div className="p-1.5">
                  <button type="button" onClick={() => { setProfileOpen(false); navigate('/settings'); }} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[#253746] hover:bg-[#F3F6F5]">
                    <Settings className="h-4 w-4 text-[#5A6B78]" />
                    <span>Workspace Settings</span>
                  </button>
                  <button type="button" onClick={handleSignOut} disabled={signingOut} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[#B9382C] hover:bg-[#FCEAEA] disabled:opacity-60">
                    <LogOut className="h-4 w-4" />
                    <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="UniOps Workspace Guide" subtitle="Unified Business Operations Platform">
        <div className="space-y-4 text-[13.5px] leading-relaxed text-[#253746]">
          <p>UniOps manages FMCG wholesale operations across customers, products, inventory, sales orders, invoices, shipments, and team roles with tenant-isolated access.</p>
          <div className="rounded-xl border border-[#E2E8E6] bg-[#F3F6F5] p-4">
            <p className="text-[12px] font-semibold text-[#123E3A]">Connected backend</p>
            <p className="mt-1 text-[13px] text-[#5A6B78]">Authentication and authorization are enforced by the Express API. Your visible modules depend on your assigned role.</p>
          </div>
          <div className="flex justify-end"><button type="button" onClick={() => setHelpOpen(false)} className="cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49]">Got it</button></div>
        </div>
      </Modal>
    </>
  );
}
