import { useMemo, useState } from 'react';
import { LayoutGrid, List, Plus } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import { ORDER_CATEGORIES } from '../data/mockOperations';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';
import CategoryIcon from '../components/ui/CategoryIcon';
import Modal from '../components/ui/Modal';
import { formatINR } from '../utils/currency';

function stockLabel(cases, reorder) {
  if (cases === 0) return 'Out of Stock';
  if (cases <= reorder) return 'Low Stock';
  return 'In Stock';
}

export default function Products() {
  const { products, addProduct, globalSearch } = useOperations();
  const [categoryTab, setCategoryTab] = useState('All');
  const [view, setView] = useState('table');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    sku: '',
    name: '',
    brand: '',
    category: ORDER_CATEGORIES[0],
    packSize: 'Case of 12',
    wholesalePrice: 24.5,
    retailMrp: 36.0,
    stockCases: 120,
  });

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryTab !== 'All' && p.category !== categoryTab) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, categoryTab, globalSearch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) return;
    const wp = Number(form.wholesalePrice) || 0;
    const mrp = Number(form.retailMrp) || wp || 1;
    addProduct({
      id: `PRD-${products.length + 1}`,
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      brand: form.brand.trim() || 'House Brand',
      category: form.category,
      packSize: form.packSize,
      wholesalePrice: wp,
      retailMrp: mrp,
      marginPct: Number((((mrp - wp) / mrp) * 100).toFixed(1)),
      stockCases: Number(form.stockCases) || 0,
      reorderPoint: 60,
      warehouse: 'Central Depot',
      expiryBatch: 'Dec 2028',
    });
    setAddOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Products Catalog"
        subtitle="Wholesale FMCG SKUs, pack configurations, pricing tiers, and gross margins."
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>Add Product</span>
          </button>
        }
      />

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...ORDER_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryTab(cat)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                  categoryTab === cat
                    ? 'bg-[#123E3A] text-white'
                    : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="inline-flex shrink-0 self-start rounded-lg border border-[#DCE3E1] bg-[#F6F8F7] p-0.5">
            <button
              type="button"
              onClick={() => setView('table')}
              aria-label="Table view"
              className={`cursor-pointer rounded-md p-1.5 ${
                view === 'table' ? 'bg-white text-[#123E3A] shadow-sm' : 'text-[#5A6B78]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-label="Grid view"
              className={`cursor-pointer rounded-md p-1.5 ${
                view === 'grid' ? 'bg-white text-[#123E3A] shadow-sm' : 'text-[#5A6B78]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>

        {view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Pack Size</th>
                  <th className="px-3 py-3 text-right">Wholesale</th>
                  <th className="px-3 py-3 text-right">MRP</th>
                  <th className="px-3 py-3 text-right">Margin</th>
                  <th className="px-4 py-3 text-center">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F0]">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7FAF9]">
                    <td className="px-4 py-3.5 font-mono text-[12px] font-semibold text-[#123E3A]">
                      {p.sku}
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="font-semibold text-[#253746]">{p.name}</p>
                      <p className="text-[12px] text-[#82929E]">{p.brand}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[#253746]">
                        <CategoryIcon category={p.category} />
                        {p.category}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-[#5A6B78]">{p.packSize}</td>
                    <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#253746]">
                      {formatINR(p.wholesalePrice)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#5A6B78]">
                      {formatINR(p.retailMrp)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#1B6B41]">
                      {p.marginPct}%
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <StatusBadge status={stockLabel(p.stockCases, p.reorderPoint)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8E6] bg-white p-4 hover:border-[#C7D6D2]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[12px] font-semibold text-[#123E3A]">{p.sku}</span>
                    <StatusBadge status={stockLabel(p.stockCases, p.reorderPoint)} />
                  </div>
                  <h3 className="mt-2 font-display text-[15px] font-bold text-[#253746]">{p.name}</h3>
                  <p className="mt-0.5 text-[12.5px] text-[#5A6B78]">
                    {p.brand} · {p.category} · {p.packSize}
                  </p>
                </div>
                <div className="mt-4 flex items-end justify-between border-t border-[#EDF2F0] pt-3">
                  <div>
                    <p className="text-[11px] text-[#82929E]">Wholesale Case</p>
                    <p className="font-mono text-[17px] font-bold text-[#253746] tabular-nums">
                      {formatINR(p.wholesalePrice)}
                    </p>
                  </div>
                  <span className="font-mono text-[12px] font-medium text-[#1B6B41] tabular-nums">
                    {p.marginPct}% margin
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add FMCG Product SKU"
        subtitle="Add a wholesale item to the local preview catalog."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">SKU Code</span>
              <input
                required
                type="text"
                value={form.sku}
                onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                placeholder="BEV-2120"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[13px] focus:border-[#123E3A] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none"
              >
                {ORDER_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Product Name</span>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Organic Oat Milk (12 × 1L)"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Wholesale (₹)</span>
              <input
                type="number"
                step="0.01"
                value={form.wholesalePrice}
                onChange={(e) => setForm((f) => ({ ...f, wholesalePrice: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">MRP (₹)</span>
              <input
                type="number"
                step="0.01"
                value={form.retailMrp}
                onChange={(e) => setForm((f) => ({ ...f, retailMrp: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Cases</span>
              <input
                type="number"
                value={form.stockCases}
                onChange={(e) => setForm((f) => ({ ...f, stockCases: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
            >
              Add Product
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
