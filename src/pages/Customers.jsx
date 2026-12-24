import { useEffect, useMemo, useState } from 'react';
import { Building2, Mail, MapPin, Pencil, Phone, Plus, RefreshCw, Search, Trash2, Users, Wallet } from 'lucide-react';
import { listCustomers, createCustomer, updateCustomer, archiveCustomer, getCustomer } from '../services/customerService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

function money(v){ return `₹${Number(v||0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`; }
const empty = { businessName:'', contactPerson:'', email:'', phone:'', gstin:'', businessType:'Retailer', creditLimit:0, address:{ line1:'', city:'', state:'', postalCode:'', country:'India' } };

export default function Customers() {
  const { notify, globalSearch } = useOperations();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = { limit: 100 };
      const q = (search || globalSearch || '').trim();
      if (q) params.search = q;
      const res = await listCustomers(params);
      setRows(res.data || []); setMeta(res.meta || null);
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to load customers.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [globalSearch]);

  const totals = useMemo(() => ({
    count: meta?.total ?? rows.length,
    credit: rows.reduce((s,c)=>s+Number(c.creditLimit||0),0),
    due: rows.reduce((s,c)=>s+Number(c.outstandingBalance||0),0),
  }), [rows, meta]);

  const openCreate = () => { setEditing(null); setForm(empty); setFormError(''); setModalOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ businessName:c.businessName||'', contactPerson:c.contactPerson||'', email:c.email||'', phone:c.phone||'', gstin:c.gstin||'', businessType:c.businessType||'Retailer', creditLimit:c.creditLimit??0, address:{ line1:c.address?.line1||'', city:c.address?.city||'', state:c.address?.state||'', postalCode:c.address?.postalCode||'', country:c.address?.country||'India' } }); setFormError(''); setModalOpen(true); };

  const save = async (e) => {
    e.preventDefault(); if (saving) return;
    setFormError('');
    if (!form.businessName.trim() || !form.phone.trim()) { setFormError('Business name and phone are required.'); return; }
    const payload = { ...form, businessName: form.businessName.trim(), contactPerson: form.contactPerson.trim(), email: form.email.trim(), phone: form.phone.trim(), gstin: form.gstin.trim(), creditLimit: Number(form.creditLimit)||0 };
    setSaving(true);
    try {
      if (editing) { await updateCustomer(editing._id, payload); notify('Customer updated'); }
      else { await createCustomer(payload); notify('Customer created'); }
      setModalOpen(false); await load();
    } catch (err) { setFormError(getApiErrorMessage(err, 'Unable to save customer.')); }
    finally { setSaving(false); }
  };

  const onArchive = async (c) => {
    if (!window.confirm(`Archive customer ${c.businessName}?`)) return;
    try { await archiveCustomer(c._id); notify('Customer archived'); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to archive customer.'), 'info'); }
  };

  const openDetail = async (c) => {
    setSelected(c); setDetail(null); setDetailLoading(true);
    try { const d = await getCustomer(c._id); setDetail(d); }
    catch (err) { setDetail({ error: getApiErrorMessage(err, 'Unable to load customer details.') }); }
    finally { setDetailLoading(false); }
  };

  return (
    <div>
      <PageHeader title="Customers" subtitle="Manage wholesale buyer accounts and credit." actions={
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
          <button type="button" onClick={openCreate} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"><Plus className="h-4 w-4" />Add Customer</button>
        </div>
      } />

      {error && <div className="mb-4 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard icon={Users} label="Total Customers" value={loading ? '—' : totals.count} tone="teal" />
        <KpiCard icon={Wallet} label="Outstanding Balance" value={loading ? '—' : money(totals.due)} tone="amber" />
        <KpiCard icon={Building2} label="Credit Limit (listed)" value={loading ? '—' : money(totals.credit)} tone="sky" />
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E8E6] px-4 py-3.5">
          <h2 className="font-display text-[15px] font-bold text-[#253746]">Customer Accounts</h2>
          <form onSubmit={(e)=>{e.preventDefault(); load();}} className="flex items-center gap-2">
            <div className="relative"><Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[#82929E]" /><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search name/phone..." className="h-9 w-56 rounded-lg border border-[#DCE3E1] pr-3 pl-8 text-[12.5px] focus:border-[#123E3A] focus:outline-none" /></div>
            <button type="submit" className="h-9 cursor-pointer rounded-lg border border-[#DCE3E1] px-3 text-[12.5px] font-medium hover:bg-[#F3F6F5]">Search</button>
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-[13.5px]">
            <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
              <th className="px-4 py-3">Business</th><th className="px-3 py-3">Contact</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">GSTIN</th><th className="px-3 py-3 text-right">Credit Limit</th><th className="px-3 py-3 text-right">Outstanding</th><th className="px-4 py-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {loading ? <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A6B78]">Loading customers...</td></tr>
              : rows.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A6B78]">No customers found.</td></tr>
              : rows.map((c) => (
                <tr key={c._id} className="hover:bg-[#F7FAF9]">
                  <td className="px-4 py-3.5 cursor-pointer" onClick={()=>openDetail(c)}>
                    <p className="font-semibold text-[#253746]">{c.businessName}</p>
                    <p className="font-mono text-[11.5px] text-[#82929E]">{c.customerCode || c._id.slice(-6)}</p>
                  </td>
                  <td className="px-3 py-3.5 text-[#253746]">{c.contactPerson || '—'}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{c.phone || '—'}</td>
                  <td className="px-3 py-3.5 font-mono text-[12px] text-[#5A6B78]">{c.gstin || '—'}</td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#253746]">{money(c.creditLimit)}</td>
                  <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#253746]">{money(c.outstandingBalance)}</td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={()=>openEdit(c)} className="cursor-pointer rounded-md p-1.5 text-[#5A6B78] hover:bg-[#F3F6F5] hover:text-[#123E3A]" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={()=>onArchive(c)} className="cursor-pointer rounded-md p-1.5 text-[#82929E] hover:bg-[#FCEAEA] hover:text-[#B9382C]" aria-label="Archive"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={modalOpen} onClose={()=>!saving && setModalOpen(false)} title={editing ? 'Edit Customer' : 'Add Customer'} subtitle={editing ? editing.businessName : 'Create a new customer account.'}>
        <form onSubmit={save} className="space-y-4">
          {formError && <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] text-[#9C2F25]">{formError}</p>}
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Business Name *</span><input required value={form.businessName} onChange={(e)=>setForm((f)=>({...f,businessName:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Contact Person</span><input value={form.contactPerson} onChange={(e)=>setForm((f)=>({...f,contactPerson:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Phone *</span><input required value={form.phone} onChange={(e)=>setForm((f)=>({...f,phone:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Email</span><input type="email" value={form.email} onChange={(e)=>setForm((f)=>({...f,email:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">GSTIN</span><input value={form.gstin} onChange={(e)=>setForm((f)=>({...f,gstin:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Business Type</span><input value={form.businessType} onChange={(e)=>setForm((f)=>({...f,businessType:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Credit Limit (₹)</span><input type="number" min="0" value={form.creditLimit} onChange={(e)=>setForm((f)=>({...f,creditLimit:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Address</span><input value={form.address.line1} onChange={(e)=>setForm((f)=>({...f,address:{...f.address,line1:e.target.value}}))} placeholder="Street / area" className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="grid grid-cols-3 gap-3">
            <input value={form.address.city} onChange={(e)=>setForm((f)=>({...f,address:{...f.address,city:e.target.value}}))} placeholder="City" className="h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" />
            <input value={form.address.state} onChange={(e)=>setForm((f)=>({...f,address:{...f.address,state:e.target.value}}))} placeholder="State" className="h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" />
            <input value={form.address.postalCode} onChange={(e)=>setForm((f)=>({...f,address:{...f.address,postalCode:e.target.value}}))} placeholder="PIN" className="h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={()=>setModalOpen(false)} disabled={saving} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving} className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Customer')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} onClose={()=>setSelected(null)} title={selected?.businessName || ''} subtitle={selected ? `${selected.customerCode || ''} • ${selected.businessType || ''}` : ''}>
        {detailLoading ? <p className="text-[13px] text-[#5A6B78]">Loading details...</p>
        : detail?.error ? <p className="text-[13px] text-[#9C2F25]">{detail.error}</p>
        : detail?.customer && (
          <div className="space-y-4 text-[13.5px]">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8E6] bg-[#F9FBFA] p-4">
              <p className="flex items-center gap-2 text-[#253746]"><Phone className="h-4 w-4 text-[#5A6B78]" />{detail.customer.phone || '—'}</p>
              <p className="flex items-center gap-2 text-[#253746]"><Mail className="h-4 w-4 text-[#5A6B78]" />{detail.customer.email || '—'}</p>
              <p className="flex items-center gap-2 text-[#253746] col-span-2"><MapPin className="h-4 w-4 text-[#5A6B78]" />{[detail.customer.address?.line1, detail.customer.address?.city, detail.customer.address?.state, detail.customer.address?.postalCode].filter(Boolean).join(', ') || '—'}</p>
              <p className="text-[#5A6B78]">GSTIN: <span className="font-mono text-[#253746]">{detail.customer.gstin || '—'}</span></p>
              <p className="text-[#5A6B78]">Outstanding: <span className="font-mono font-semibold text-[#253746]">{money(detail.customer.outstandingBalance)}</span></p>
            </div>
            <div>
              <h3 className="text-[13px] font-semibold text-[#253746]">Recent Orders</h3>
              <div className="mt-2 space-y-2">
                {(detail.orderHistory || []).length === 0 ? <p className="text-[12.5px] text-[#5A6B78]">No orders yet.</p>
                : detail.orderHistory.slice(0,8).map((o) => (
                  <div key={o._id} className="flex items-center justify-between rounded-lg border border-[#EDF2F0] px-3 py-2 text-[12.5px]">
                    <span className="font-mono text-[#123E3A]">{o.orderNumber}</span>
                    <StatusBadge status={o.status} />
                    <span className="font-mono text-[#253746]">{money(o.grandTotal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
