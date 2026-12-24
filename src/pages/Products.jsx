import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { listProducts, createProduct, updateProduct } from '../services/productService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../utils/permissions.js';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';
import CategoryIcon from '../components/ui/CategoryIcon';
import Modal from '../components/ui/Modal';

function formatINR(v) {
  const n = Number(v || 0);
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function stockLabel(stock, min) {
  const s = Number(stock || 0);
  const m = Number(min || 0);
  if (s <= 0) return 'Out of Stock';
  if (s <= m) return 'Low Stock';
  return 'In Stock';
}

const emptyForm = {
  sku: '', name: '', brand: '', category: 'Beverages', unit: 'Carton', unitsPerCarton: 1,
  purchasePrice: '', sellingPrice: '', mrp: '', gstPercent: 5, hsnCode: '', stockQuantity: 0, minStockLevel: 10, description: ''
};

export default function Products() {
  const { globalSearch, notify } = useOperations();
  const { user } = useAuth();
  const canManageProducts = [ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN].includes(user?.role);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryTab, setCategoryTab] = useState('All');
  const [view, setView] = useState('table');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [searchLocal, setSearchLocal] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 100 };
      const q = (searchLocal || globalSearch || '').trim();
      if (q) params.search = q;
      if (categoryTab !== 'All') params.category = categoryTab;
      const res = await listProducts(params);
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load products.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [categoryTab, globalSearch]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  const filtered = useMemo(() => {
    const q = (searchLocal || '').trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.name, p.sku, p.brand, p.category, p.hsnCode].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [products, searchLocal]);

  const openCreate = () => { if (!canManageProducts) return; setEditing(null); setForm(emptyForm); setFormError(''); setModalOpen(true); };
  const openEdit = (p) => {
    if (!canManageProducts) return;
    setEditing(p);
    setForm({
      sku: p.sku || '', name: p.name || '', brand: p.brand || '', category: p.category || 'Beverages',
      unit: p.unit || 'Carton', unitsPerCarton: p.unitsPerCarton ?? 1, purchasePrice: p.purchasePrice ?? '',
      sellingPrice: p.sellingPrice ?? '', mrp: p.mrp ?? '', gstPercent: p.gstPercent ?? 0, hsnCode: p.hsnCode || '',
      stockQuantity: p.stockQuantity ?? 0, minStockLevel: p.minStockLevel ?? 0, description: p.description || '', isActive: p.isActive !== false,
    });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving || !canManageProducts) return;
    setFormError('');
    if (!form.name.trim() || !form.sku.trim() || !form.category.trim()) { setFormError('SKU, name, and category are required.'); return; }
    const payload = {
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      unit: form.unit.trim() || 'Carton',
      unitsPerCarton: Number(form.unitsPerCarton) || 1,
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      mrp: form.mrp === '' ? undefined : Number(form.mrp),
      gstPercent: Number(form.gstPercent),
      hsnCode: form.hsnCode.trim(),
      minStockLevel: Number(form.minStockLevel) || 0,
      description: form.description.trim(),
    };
    if ([payload.purchasePrice, payload.sellingPrice, payload.gstPercent].some((n) => Number.isNaN(n) || n < 0)) {
      setFormError('Prices and GST must be valid non-negative numbers.'); return;
    }
    setSaving(true);
    try {
      if (editing) {
        const update = { ...payload, isActive: form.isActive !== false };
        delete update.sku; // SKU immutable-ish; backend allows but safer to avoid accidental conflict
        await updateProduct(editing._id, update);
        notify('Product updated');
      } else {
        payload.stockQuantity = Math.max(0, Math.floor(Number(form.stockQuantity) || 0));
        await createProduct(payload);
        notify('Product created');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Unable to save product.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (p) => {
    if (!canManageProducts) return;
    if (!window.confirm(`Deactivate ${p.name} (${p.sku})? It will be hidden from active lists.`)) return;
    try {
      await updateProduct(p._id, { isActive: false });
      notify('Product deactivated');
      await load();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Unable to deactivate product.'), 'info');
    }
  };

  return (
    <div>
      <PageHeader
        title="Products Catalog"
        subtitle="Manage FMCG SKUs, pricing, GST and stock levels."
        actions={
          <div className="flex items-center gap-2">
            <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {canManageProducts && (
              <button type="button" onClick={openCreate} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]">
                <Plus className="h-4 w-4" strokeWidth={2.4} />
                <span>Add Product</span>
              </button>
            )}
          </div>
        }
      />

      {error && <div className="mb-4 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button key={cat} type="button" onClick={() => setCategoryTab(cat)} className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${categoryTab === cat ? 'bg-[#123E3A] text-white' : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input value={searchLocal} onChange={(e) => setSearchLocal(e.target.value)} placeholder="Search SKU/name..." className="h-9 w-52 rounded-lg border border-[#DCE3E1] px-3 text-[12.5px] focus:border-[#123E3A] focus:outline-none" />
            <div className="inline-flex shrink-0 rounded-lg border border-[#DCE3E1] bg-[#F6F8F7] p-0.5">
              <button type="button" onClick={() => setView('table')} aria-label="Table view" className={`cursor-pointer rounded-md p-1.5 ${view === 'table' ? 'bg-white text-[#123E3A] shadow-sm' : 'text-[#5A6B78]'}`}><List className="h-4 w-4" /></button>
              <button type="button" onClick={() => setView('grid')} aria-label="Grid view" className={`cursor-pointer rounded-md p-1.5 ${view === 'grid' ? 'bg-white text-[#123E3A] shadow-sm' : 'text-[#5A6B78]'}`}><LayoutGrid className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="px-4 py-12 text-center text-[13.5px] text-[#5A6B78]">Loading products...</div>
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">GST</th>
                  {canManageProducts && <th className="px-3 py-3 text-right">Purchase</th>}
                  <th className="px-3 py-3 text-right">Selling</th>
                  <th className="px-3 py-3 text-right">Stock</th>
                  <th className="px-3 py-3 text-center">Status</th>
                  {canManageProducts && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F0]">
                {filtered.length === 0 ? (
                  <tr><td colSpan={canManageProducts ? 9 : 7} className="px-4 py-12 text-center text-[13.5px] text-[#5A6B78]">No products found.{canManageProducts ? ' Add a product to get started.' : ''}</td></tr>
                ) : filtered.map((p) => (
                  <tr key={p._id} className="hover:bg-[#F7FAF9]">
                    <td className="px-4 py-3.5 font-mono text-[12px] font-semibold text-[#123E3A]">{p.sku}</td>
                    <td className="px-3 py-3.5">
                      <p className="font-semibold text-[#253746]">{p.name}</p>
                      <p className="text-[12px] text-[#82929E]">{p.brand || '—'} {p.hsnCode ? `• HSN ${p.hsnCode}` : ''}</p>
                    </td>
                    <td className="px-3 py-3.5"><span className="inline-flex items-center gap-1.5 text-[#253746]"><CategoryIcon category={p.category} />{p.category}</span></td>
                    <td className="px-3 py-3.5 font-mono text-[12px] text-[#5A6B78]">{Number(p.gstPercent || 0)}%</td>
                    {canManageProducts && <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#5A6B78]">{formatINR(p.purchasePrice)}</td>}
                    <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#253746]">{formatINR(p.sellingPrice)}</td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#253746]">{p.stockQuantity} <span className="text-[#82929E]">{p.unit || ''}</span></td>
                    <td className="px-3 py-3.5 text-center"><StatusBadge status={stockLabel(p.stockQuantity, p.minStockLevel)} /></td>
                    {canManageProducts && (
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEdit(p)} className="cursor-pointer rounded-md p-1.5 text-[#5A6B78] hover:bg-[#F3F6F5] hover:text-[#123E3A]" aria-label="Edit product"><Pencil className="h-4 w-4" /></button>
                          <button type="button" onClick={() => handleDeactivate(p)} className="cursor-pointer rounded-md p-1.5 text-[#82929E] hover:bg-[#FCEAEA] hover:text-[#B9382C]" aria-label="Deactivate product"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <div key={p._id} className="flex flex-col justify-between rounded-xl border border-[#E2E8E6] bg-white p-4 hover:border-[#C7D6D2]">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[12px] font-semibold text-[#123E3A]">{p.sku}</span>
                    <StatusBadge status={stockLabel(p.stockQuantity, p.minStockLevel)} />
                  </div>
                  <h3 className="mt-2 font-display text-[15px] font-bold text-[#253746]">{p.name}</h3>
                  <p className="mt-0.5 text-[12.5px] text-[#5A6B78]">{p.brand || '—'} • {p.category} • GST {Number(p.gstPercent || 0)}%</p>
                </div>
                <div className="mt-4 flex items-end justify-between border-t border-[#EDF2F0] pt-3">
                  <div>
                    <p className="text-[11px] text-[#82929E]">Selling Price</p>
                    <p className="font-mono text-[17px] font-bold text-[#253746] tabular-nums">{formatINR(p.sellingPrice)}</p>
                  </div>
                  {canManageProducts && (
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => openEdit(p)} className="cursor-pointer rounded-md p-1.5 text-[#5A6B78] hover:bg-[#F3F6F5]"><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => handleDeactivate(p)} className="cursor-pointer rounded-md p-1.5 text-[#82929E] hover:bg-[#FCEAEA] hover:text-[#B9382C]"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {meta && <div className="border-t border-[#EDF2F0] px-4 py-2.5 text-[12px] text-[#5A6B78]">Showing {filtered.length} of {meta.total} products</div>}
      </section>

      <Modal open={modalOpen} onClose={() => !saving && setModalOpen(false)} title={editing ? 'Edit Product' : 'Add Product'} subtitle={editing ? `Update ${editing.sku}` : 'Create a new SKU in the catalog.'}>
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] text-[#9C2F25]">{formError}</p>}
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">SKU</span><input required disabled={!!editing} value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[13px] focus:border-[#123E3A] focus:outline-none disabled:bg-[#F7FAF9]" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Category</span><input required value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Product Name</span><input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Brand</span><input value={form.brand} onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">HSN Code</span><input value={form.hsnCode} onChange={(e) => setForm((f) => ({ ...f, hsnCode: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Purchase (₹)</span><input required type="number" min="0" step="0.01" value={form.purchasePrice} onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Selling (₹)</span><input required type="number" min="0" step="0.01" value={form.sellingPrice} onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">GST %</span><input required type="number" min="0" max="100" step="0.01" value={form.gstPercent} onChange={(e) => setForm((f) => ({ ...f, gstPercent: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Unit</span><input value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Min Stock</span><input type="number" min="0" value={form.minStockLevel} onChange={(e) => setForm((f) => ({ ...f, minStockLevel: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
            {!editing && <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Opening Stock</span><input type="number" min="0" value={form.stockQuantity} onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>}
            {editing && <label className="flex items-center gap-2 pt-7 text-[13px] text-[#253746]"><input type="checkbox" checked={form.isActive !== false} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="h-4 w-4 accent-[#123E3A]" />Active</label>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving} className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Product')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
