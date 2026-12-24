import { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { listOrders, createOrder, confirmOrder } from '../services/orderService.js';
import { listCustomers } from '../services/customerService.js';
import { listProducts } from '../services/productService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

function formatINR(v) { const n = Number(v || 0); return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`; }
function fmtDate(d) { if (!d) return '-'; const dt = new Date(d); return Number.isNaN(dt.getTime()) ? '-' : dt.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }); }

export default function SalesOrders() {
  const navigate = useNavigate();
  const { notify } = useOperations();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ customerId: '', notes: '', expectedDeliveryDate: '' });
  const [items, setItems] = useState([{ productId: '', quantity: 1, discountPercent: 0 }]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = { limit: 50 };
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      const res = await listOrders(params);
      setOrders(res.data || []); setMeta(res.meta || null);
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to load orders.')); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [status]);

  const openCreate = async () => {
    setFormError(''); setForm({ customerId: '', notes: '', expectedDeliveryDate: '' }); setItems([{ productId: '', quantity: 1, discountPercent: 0 }]); setModalOpen(true);
    try {
      const [cRes, pRes] = await Promise.all([listCustomers({ limit: 100, isArchived: 'false' }), listProducts({ limit: 100, isActive: 'true' })]);
      setCustomers(cRes.data || []); setProducts(pRes.data || []);
    } catch (err) { setFormError(getApiErrorMessage(err, 'Unable to load customers/products.')); }
  };

  const setItem = (idx, patch) => setItems((prev) => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));
  const addItem = () => setItems((prev) => [...prev, { productId: '', quantity: 1, discountPercent: 0 }]);
  const removeItem = (idx) => setItems((prev) => prev.length === 1 ? prev : prev.filter((_, i) => i !== idx));

  const totalPreview = useMemo(() => {
    return items.reduce((sum, it) => {
      const p = products.find((x) => x._id === it.productId);
      if (!p) return sum;
      const qty = Number(it.quantity) || 0;
      const disc = Number(it.discountPercent) || 0;
      const line = (Number(p.sellingPrice) * qty) * (1 - disc / 100);
      const gst = line * (Number(p.gstPercent || 0) / 100);
      return sum + line + gst;
    }, 0);
  }, [items, products]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (saving) return;
    setFormError('');
    if (!form.customerId) { setFormError('Select a customer.'); return; }
    const cleanItems = items.filter((it) => it.productId && Number(it.quantity) > 0).map((it) => ({ productId: it.productId, quantity: Number(it.quantity), discountPercent: Number(it.discountPercent) || 0 }));
    if (cleanItems.length === 0) { setFormError('Add at least one product line.'); return; }
    setSaving(true);
    try {
      await createOrder({ customerId: form.customerId, items: cleanItems, asDraft: false, notes: form.notes || undefined, expectedDeliveryDate: form.expectedDeliveryDate || undefined });
      notify('Order created');
      setModalOpen(false);
      await load();
    } catch (err) { setFormError(getApiErrorMessage(err, 'Unable to create order.')); }
    finally { setSaving(false); }
  };

  const handleConfirm = async (e, order) => {
    e.stopPropagation();
    if (confirmingId) return;
    if (!window.confirm(`Confirm ${order.orderNumber}? This will validate stock, deduct inventory, and generate a GST invoice.`)) return;
    setConfirmingId(order._id);
    try { await confirmOrder(order._id); notify(`Order ${order.orderNumber} confirmed`); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to confirm order.'), 'info'); }
    finally { setConfirmingId(null); }
  };

  return (
    <div>
      <PageHeader title="Sales Orders" subtitle="Create and manage wholesale sales orders." actions={
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
          <button type="button" onClick={openCreate} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"><Plus className="h-4 w-4" />New Order</button>
        </div>
      } />

      {error && <div className="mb-4 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {['', 'DRAFT','PENDING','CONFIRMED','PROCESSING','PACKED','SHIPPED','DELIVERED','CANCELLED'].map((s) => (
              <button key={s || 'all'} type="button" onClick={() => setStatus(s)} className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold ${status===s ? 'bg-[#123E3A] text-white' : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'}`}>{s || 'All'}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex items-center gap-2">
            <div className="relative"><Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[#82929E]" /><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Order number..." className="h-9 w-48 rounded-lg border border-[#DCE3E1] pr-3 pl-8 text-[12.5px] focus:border-[#123E3A] focus:outline-none" /></div>
            <button type="submit" className="h-9 cursor-pointer rounded-lg border border-[#DCE3E1] px-3 text-[12.5px] font-medium hover:bg-[#F3F6F5]">Search</button>
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
              <th className="px-4 py-3">Order #</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Items</th><th className="px-3 py-3 text-right">Total</th><th className="px-3 py-3">Status</th><th className="px-4 py-3 text-right">Action</th>
            </tr></thead>
            <tbody className="divide-y divide-[#EDF2F0] text-[13.5px]">
              {loading ? <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A6B78]">Loading orders...</td></tr>
              : orders.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A6B78]">No orders found.</td></tr>
              : orders.map((o) => (
                <tr key={o._id} className="cursor-pointer hover:bg-[#F7FAF9]" onClick={() => navigate(`/sales-orders/${o._id}`)}>
                  <td className="px-4 py-3 font-mono text-[12.5px] font-semibold text-[#123E3A]">{o.orderNumber}</td>
                  <td className="px-3 py-3 text-[#253746]">{o.customerId?.businessName || '—'}</td>
                  <td className="px-3 py-3 text-[#5A6B78]">{fmtDate(o.createdAt)}</td>
                  <td className="px-3 py-3 text-[#5A6B78] tabular-nums">{o.items?.length || 0}</td>
                  <td className="px-3 py-3 text-right font-mono font-medium text-[#253746] tabular-nums">{formatINR(o.grandTotal)}</td>
                  <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {(o.status === 'DRAFT' || o.status === 'PENDING') && (
                      <button type="button" disabled={confirmingId===o._id} onClick={(e) => handleConfirm(e, o)} className="cursor-pointer rounded-lg bg-[#123E3A] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#184E49] disabled:opacity-60">{confirmingId===o._id ? 'Confirming...' : 'Confirm'}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {meta && <div className="border-t border-[#EDF2F0] px-4 py-2.5 text-[12px] text-[#5A6B78]">Showing {orders.length} of {meta.total} orders</div>}
      </section>

      <Modal open={modalOpen} onClose={() => !saving && setModalOpen(false)} title="Create Sales Order" subtitle="Stock and totals are validated by the backend.">
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] text-[#9C2F25]">{formError}</p>}
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Customer</span>
            <select required value={form.customerId} onChange={(e)=>setForm((f)=>({...f,customerId:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none">
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.businessName} ({c.customerCode})</option>)}
            </select>
          </label>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><span className="text-[12.5px] font-medium text-[#253746]">Line Items</span><button type="button" onClick={addItem} className="cursor-pointer text-[12px] font-semibold text-[#123E3A] hover:underline">+ Add line</button></div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 rounded-lg border border-[#EDF2F0] p-2.5">
                <select required value={it.productId} onChange={(e)=>setItem(idx,{productId:e.target.value})} className="col-span-6 h-9 rounded-lg border border-[#DCE3E1] bg-white px-2 text-[12.5px] focus:border-[#123E3A] focus:outline-none">
                  <option value="">Select product</option>
                  {products.map((p) => <option key={p._id} value={p._id}>{p.sku} - {p.name} (₹{p.sellingPrice}, stock {p.stockQuantity})</option>)}
                </select>
                <input type="number" min="1" value={it.quantity} onChange={(e)=>setItem(idx,{quantity:e.target.value})} placeholder="Qty" className="col-span-2 h-9 rounded-lg border border-[#DCE3E1] px-2 text-[12.5px] tabular-nums focus:border-[#123E3A] focus:outline-none" />
                <input type="number" min="0" max="100" value={it.discountPercent} onChange={(e)=>setItem(idx,{discountPercent:e.target.value})} placeholder="Disc %" className="col-span-2 h-9 rounded-lg border border-[#DCE3E1] px-2 text-[12.5px] tabular-nums focus:border-[#123E3A] focus:outline-none" />
                <button type="button" onClick={()=>removeItem(idx)} className="col-span-2 cursor-pointer rounded-lg border border-[#E2E8E6] text-[12px] text-[#9C2F25] hover:bg-[#FCEAEA]">Remove</button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Expected Delivery</span><input type="date" value={form.expectedDeliveryDate} onChange={(e)=>setForm((f)=>({...f,expectedDeliveryDate:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <div className="flex items-end justify-end pb-2 text-[13px] text-[#5A6B78]">Estimated total: <span className="ml-2 font-mono font-semibold text-[#253746]">{formatINR(totalPreview)}</span></div>
          </div>
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Notes</span><textarea value={form.notes} onChange={(e)=>setForm((f)=>({...f,notes:e.target.value}))} rows={2} className="mt-1.5 w-full rounded-lg border border-[#DCE3E1] px-3 py-2 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={()=>setModalOpen(false)} disabled={saving} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving} className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{saving ? 'Creating...' : 'Create Order'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
