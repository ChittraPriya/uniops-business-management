import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Boxes, PackageX, RefreshCw, Warehouse } from 'lucide-react';
import { getInventorySummary, listLowStock, listTransactions, stockIn, stockOut, adjustStock } from '../services/inventoryService.js';
import { listProducts } from '../services/productService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

function money(v){ return `₹${Number(v||0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`; }
function fmtDate(d){ if(!d) return '-'; const dt=new Date(d); return Number.isNaN(dt.getTime())?'-':dt.toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}); }

export default function Inventory() {
  const { notify } = useOperations();
  const [summary, setSummary] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [txns, setTxns] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // {type:'in'|'out'|'adjust'}
  const [form, setForm] = useState({ productId:'', quantity:'', delta:'', newQuantity:'', reason:'' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [sum, low, tr, pr] = await Promise.all([
        getInventorySummary(),
        listLowStock({ limit: 50 }),
        listTransactions({ limit: 20 }),
        listProducts({ limit: 100, isActive: 'true' }),
      ]);
      setSummary(sum); setLowStock(low.data || []); setTxns(tr.data || []); setProducts(pr.data || []);
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to load inventory data.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const open = (type) => { setForm({ productId: products[0]?._id || '', quantity:'', delta:'', newQuantity:'', reason:'' }); setFormError(''); setModal(type); };

  const submit = async (e) => {
    e.preventDefault(); if (saving) return;
    setFormError('');
    if (!form.productId) { setFormError('Select a product.'); return; }
    setSaving(true);
    try {
      if (modal === 'in') {
        const qty = Number(form.quantity); if (!qty || qty <= 0) throw new Error('Quantity must be greater than 0.');
        await stockIn({ productId: form.productId, quantity: qty, reason: form.reason || 'Manual stock in' });
        notify('Stock received');
      } else if (modal === 'out') {
        const qty = Number(form.quantity); if (!qty || qty <= 0) throw new Error('Quantity must be greater than 0.');
        await stockOut({ productId: form.productId, quantity: qty, reason: form.reason || 'Manual stock out' });
        notify('Stock deducted');
      } else {
        const hasNew = form.newQuantity !== '';
        const hasDelta = form.delta !== '';
        if (!hasNew && !hasDelta) throw new Error('Provide new quantity or delta.');
        const payload = { productId: form.productId, reason: form.reason || 'Manual adjustment' };
        if (hasNew) payload.newQuantity = Number(form.newQuantity); else payload.delta = Number(form.delta);
        await adjustStock(payload);
        notify('Stock adjusted');
      }
      setModal(null); await load();
    } catch (err) { setFormError(getApiErrorMessage(err, err.message || 'Unable to update stock.')); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Track stock levels, low-stock alerts, and inventory ledger transactions." actions={
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
          <button type="button" onClick={()=>open('in')} className="cursor-pointer rounded-lg bg-[#123E3A] px-3.5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#184E49]">Stock In</button>
          <button type="button" onClick={()=>open('out')} className="cursor-pointer rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#253746] hover:bg-[#F3F6F5]">Stock Out</button>
          <button type="button" onClick={()=>open('adjust')} className="cursor-pointer rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#253746] hover:bg-[#F3F6F5]">Adjust</button>
        </div>
      } />

      {error && <div className="mb-4 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Boxes} label="Total Units" value={loading ? '—' : Number(summary?.totalUnits||0).toLocaleString('en-IN')} tone="teal" />
        <KpiCard icon={Warehouse} label="Inventory Value (Cost)" value={loading ? '—' : money(summary?.inventoryCostValue)} tone="sky" />
        <KpiCard icon={AlertTriangle} label="Low Stock SKUs" value={loading ? '—' : (summary?.lowStockCount ?? 0)} tone="amber" />
        <KpiCard icon={PackageX} label="Out of Stock" value={loading ? '—' : (summary?.outOfStockCount ?? 0)} tone="red" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-6">
          <div className="border-b border-[#E2E8E6] px-5 py-4"><h2 className="font-display text-[15px] font-bold text-[#253746]">Low Stock Products</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
              <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]"><th className="px-4 py-3">SKU</th><th className="px-3 py-3">Product</th><th className="px-3 py-3 text-right">Stock</th><th className="px-3 py-3 text-right">Min</th><th className="px-4 py-3">Status</th></tr></thead>
              <tbody className="divide-y divide-[#EDF2F0]">
                {loading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-[#5A6B78]">Loading...</td></tr>
                : lowStock.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-[#5A6B78]">No low-stock products.</td></tr>
                : lowStock.map((p) => (
                  <tr key={p._id} className="hover:bg-[#F7FAF9]">
                    <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[#123E3A]">{p.sku}</td>
                    <td className="px-3 py-3 text-[#253746]">{p.name}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#253746]">{p.stockQuantity}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#82929E]">{p.minStockLevel}</td>
                    <td className="px-4 py-3"><StatusBadge status={Number(p.stockQuantity) <= 0 ? 'Out of Stock' : 'Low Stock'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-6">
          <div className="border-b border-[#E2E8E6] px-5 py-4"><h2 className="font-display text-[15px] font-bold text-[#253746]">Recent Inventory Transactions</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
              <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]"><th className="px-4 py-3">Time</th><th className="px-3 py-3">Product</th><th className="px-3 py-3">Type</th><th className="px-3 py-3 text-right">Change</th><th className="px-4 py-3 text-right">New Stock</th></tr></thead>
              <tbody className="divide-y divide-[#EDF2F0]">
                {loading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-[#5A6B78]">Loading...</td></tr>
                : txns.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-[#5A6B78]">No transactions yet.</td></tr>
                : txns.map((t) => (
                  <tr key={t._id} className="hover:bg-[#F7FAF9]">
                    <td className="px-4 py-3 text-[12px] text-[#5A6B78] whitespace-nowrap">{fmtDate(t.createdAt)}</td>
                    <td className="px-3 py-3 text-[#253746]">{t.productId?.name || t.productId?.sku || '—'}</td>
                    <td className="px-3 py-3"><span className="rounded-md bg-[#F3F6F5] px-2 py-1 text-[11px] font-semibold text-[#5A6B78]">{t.type}</span></td>
                    <td className={`px-3 py-3 text-right font-mono font-semibold tabular-nums ${Number(t.quantityChange) >= 0 ? 'text-[#1B6B41]' : 'text-[#B9382C]'}`}>{Number(t.quantityChange) > 0 ? '+' : ''}{t.quantityChange}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#253746]">{t.newStock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <Modal open={Boolean(modal)} onClose={() => !saving && setModal(null)} title={modal === 'in' ? 'Stock In' : modal === 'out' ? 'Stock Out' : 'Adjust Stock'} subtitle="Inventory changes are recorded in the backend ledger.">
        <form onSubmit={submit} className="space-y-4">
          {formError && <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] text-[#9C2F25]">{formError}</p>}
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Product</span>
            <select value={form.productId} onChange={(e)=>setForm((f)=>({...f,productId:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none">
              <option value="">Select product</option>
              {products.map((p) => <option key={p._id} value={p._id}>{p.sku} - {p.name} (current: {p.stockQuantity})</option>)}
            </select>
          </label>
          {(modal === 'in' || modal === 'out') && (
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Quantity</span><input type="number" min="1" value={form.quantity} onChange={(e)=>setForm((f)=>({...f,quantity:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
          )}
          {modal === 'adjust' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">New Quantity (optional)</span><input type="number" min="0" value={form.newQuantity} onChange={(e)=>setForm((f)=>({...f,newQuantity:e.target.value, delta: e.target.value!==''?'':f.delta}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
              <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Delta (optional)</span><input type="number" value={form.delta} onChange={(e)=>setForm((f)=>({...f,delta:e.target.value, newQuantity: e.target.value!==''?'':f.newQuantity}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
            </div>
          )}
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Reason</span><input value={form.reason} onChange={(e)=>setForm((f)=>({...f,reason:e.target.value}))} placeholder="Reason for stock change" className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={()=>setModal(null)} disabled={saving} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving} className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{saving ? 'Saving...' : 'Apply'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
