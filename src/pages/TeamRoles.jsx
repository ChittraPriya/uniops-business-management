import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Shield } from 'lucide-react';
import { listUsers, createUser, assignUserRole, setUserStatus } from '../services/userService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES, getRoleLabel } from '../utils/permissions.js';
import PageHeader from '../components/ui/PageHeader';
import Avatar from '../components/ui/Avatar';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

const ROLE_OPTIONS = [
  ROLES.BUSINESS_ADMIN,
  ROLES.SALES_EXECUTIVE,
  ROLES.INVENTORY_MANAGER,
  ROLES.LOGISTICS_MANAGER,
];

const MATRIX = [
  { role: ROLES.SUPER_ADMIN, perms: { Dashboard:'Yes', Products:'Yes', Customers:'Yes', Inventory:'Yes', Orders:'Yes', Invoices:'Yes', Shipments:'Yes', Users:'Yes' } },
  { role: ROLES.BUSINESS_ADMIN, perms: { Dashboard:'Yes', Products:'Yes', Customers:'Yes', Inventory:'Yes', Orders:'Yes', Invoices:'Yes', Shipments:'Yes', Users:'Yes' } },
  { role: ROLES.SALES_EXECUTIVE, perms: { Dashboard:'Yes', Products:'View', Customers:'Yes', Inventory:'View', Orders:'Yes', Invoices:'View/Pay no', Shipments:'No', Users:'No' } },
  { role: ROLES.INVENTORY_MANAGER, perms: { Dashboard:'Yes', Products:'Yes', Customers:'No', Inventory:'Yes', Orders:'Status', Invoices:'No', Shipments:'No', Users:'No' } },
  { role: ROLES.LOGISTICS_MANAGER, perms: { Dashboard:'Yes', Products:'No', Customers:'No', Inventory:'No', Orders:'Status', Invoices:'No', Shipments:'Yes', Users:'No' } },
];

export default function TeamRoles() {
  const { notify } = useOperations();
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({ name:'', email:'', password:'', phone:'', role: ROLES.SALES_EXECUTIVE });

  const isSuper = me?.role === ROLES.SUPER_ADMIN;
  const availableRoles = isSuper ? [ROLES.SUPER_ADMIN, ...ROLE_OPTIONS] : ROLE_OPTIONS;

  const load = async () => {
    setLoading(true); setError('');
    try { const res = await listUsers({ limit: 100 }); setUsers(res.data || []); setMeta(res.meta || null); }
    catch (err) { setError(getApiErrorMessage(err, 'Unable to load users.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const onCreate = async (e) => {
    e.preventDefault(); if (saving) return;
    setFormError('');
    if (!form.name.trim() || !form.email.trim() || !form.password) { setFormError('Name, email, and password are required.'); return; }
    setSaving(true);
    try {
      await createUser({ name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim(), role: form.role });
      notify('User created'); setModalOpen(false); setForm({ name:'', email:'', password:'', phone:'', role: ROLES.SALES_EXECUTIVE }); await load();
    } catch (err) { setFormError(getApiErrorMessage(err, 'Unable to create user.')); }
    finally { setSaving(false); }
  };

  const onRole = async (u, role) => {
    try { await assignUserRole(u._id, role); notify('Role updated'); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to update role.'), 'info'); }
  };
  const onToggle = async (u) => {
    try { await setUserStatus(u._id, !u.isActive); notify(`User ${!u.isActive ? 'activated' : 'deactivated'}`); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to update status.'), 'info'); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Team & Roles" subtitle="Manage organization users and role assignments." actions={
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
          <button type="button" onClick={()=>{setFormError(''); setModalOpen(true);}} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"><Plus className="h-4 w-4" />Add User</button>
        </div>
      } />
      {error && <div className="rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="border-b border-[#E2E8E6] px-5 py-3.5"><h2 className="font-display text-[15px] font-bold text-[#253746]">Team Members {meta ? `(${meta.total})` : ''}</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13.5px]">
            <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
              <th className="px-5 py-3">Member</th><th className="px-3 py-3">Role</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {loading ? <tr><td colSpan={5} className="px-5 py-10 text-center text-[#5A6B78]">Loading users...</td></tr>
              : users.length === 0 ? <tr><td colSpan={5} className="px-5 py-10 text-center text-[#5A6B78]">No users found.</td></tr>
              : users.map((u) => (
                <tr key={u._id} className="hover:bg-[#F7FAF9]">
                  <td className="px-5 py-3.5"><div className="flex items-center gap-3"><Avatar name={u.name} size="md" /><div><p className="font-semibold text-[#253746]">{u.name}</p><p className="text-[12px] text-[#82929E]">{u.email}</p></div></div></td>
                  <td className="px-3 py-3.5">
                    <select value={u.role} onChange={(e)=>onRole(u, e.target.value)} disabled={u._id === me?._id} className="h-9 rounded-lg border border-[#DCE3E1] bg-white px-2 text-[12.5px] text-[#253746] focus:border-[#123E3A] focus:outline-none disabled:bg-[#F7FAF9]">
                      {availableRoles.map((r) => <option key={r} value={r}>{getRoleLabel(r)}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{u.phone || '—'}</td>
                  <td className="px-3 py-3.5"><StatusBadge status={u.isActive ? 'Active' : 'Credit Hold'} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <button type="button" onClick={()=>onToggle(u)} disabled={u._id === me?._id} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-3 py-1.5 text-[12px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-50">{u.isActive ? 'Deactivate' : 'Activate'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="border-b border-[#E2E8E6] px-5 py-3.5 flex items-center gap-2"><Shield className="h-4 w-4 text-[#123E3A]" /><div><h2 className="font-display text-[15px] font-bold text-[#253746]">Role Permission Matrix (backend-enforced)</h2><p className="text-[12.5px] text-[#5A6B78]">Read-only reference. Actual enforcement is handled by backend RBAC middleware.</p></div></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[12.5px]">
            <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]"><th className="px-5 py-3">Role</th>{['Dashboard','Products','Customers','Inventory','Orders','Invoices','Shipments','Users'].map((h)=><th key={h} className="px-3 py-3 text-center">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {MATRIX.map((row) => (
                <tr key={row.role}><td className="px-5 py-3 font-semibold text-[#253746]">{getRoleLabel(row.role)}</td>{Object.values(row.perms).map((v,i)=><td key={i} className="px-3 py-3 text-center text-[#5A6B78]">{v}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={modalOpen} onClose={()=>!saving && setModalOpen(false)} title="Add Team Member" subtitle="Create a user account (password will be hashed by backend).">
        <form onSubmit={onCreate} className="space-y-4">
          {formError && <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] text-[#9C2F25]">{formError}</p>}
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Full Name</span><input required value={form.name} onChange={(e)=>setForm((f)=>({...f,name:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Email</span><input required type="email" value={form.email} onChange={(e)=>setForm((f)=>({...f,email:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Phone</span><input value={form.phone} onChange={(e)=>setForm((f)=>({...f,phone:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Temporary Password</span><input required type="password" value={form.password} onChange={(e)=>setForm((f)=>({...f,password:e.target.value}))} placeholder="Min 8 chars, upper/lower/number/special" className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Role</span>
            <select value={form.role} onChange={(e)=>setForm((f)=>({...f,role:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none">
              {availableRoles.map((r) => <option key={r} value={r}>{getRoleLabel(r)}</option>)}
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={()=>setModalOpen(false)} disabled={saving} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving} className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{saving ? 'Creating...' : 'Create User'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
