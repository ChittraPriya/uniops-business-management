import { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, PackageX, RefreshCw, Warehouse } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import { formatINRWhole } from '../utils/currency';

export default function Inventory() {
  const { products, adjustInventory, globalSearch } = useOperations();
  const [hub, setHub] = useState('All Warehouses');
  const [stockFilter, setStockFilter] = useState('All');
  const [adjustItem, setAdjustItem] = useState(null);
  const [delta, setDelta] = useState(25);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (hub !== 'All Warehouses' && p.warehouse !== hub) return false;
      if (stockFilter === 'Low Stock' && !(p.stockCases > 0 && p.stockCases <= p.reorderPoint)) {
        return false;
      }
      if (stockFilter === 'Out of Stock' && p.stockCases !== 0) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.warehouse.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, hub, stockFilter, globalSearch]);

  const totalCases = products.reduce((s, p) => s + p.stockCases, 0);
  const lowCount = products.filter((p) => p.stockCases > 0 && p.stockCases <= p.reorderPoint).length;
  const outCount = products.filter((p) => p.stockCases === 0).length;
  const inventoryValue = products.reduce((s, p) => s + p.stockCases * p.wholesalePrice, 0);

  const handleAdjust = (e) => {
    e.preventDefault();
    if (!adjustItem) return;
    adjustInventory(adjustItem.id, Number(delta) || 0);
    setAdjustItem(null);
    setDelta(25);
  };

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Track warehouse case counts, reorder thresholds, and batch expiry across depots."
      />

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Boxes} label="Total Cases on Hand" value={totalCases.toLocaleString('en-IN')} tone="teal" />
        <KpiCard
          icon={Warehouse}
          label="Inventory Value"
          value={formatINRWhole(inventoryValue)}
          tone="sky"
        />
        <KpiCard icon={AlertTriangle} label="Low Stock SKUs" value={lowCount} tone="amber" />
        <KpiCard icon={PackageX} label="Out of Stock" value={outCount} tone="red" />
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Low Stock', 'Out of Stock'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStockFilter(tab)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  stockFilter === tab
                    ? 'bg-[#123E3A] text-white'
                    : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            value={hub}
            onChange={(e) => setHub(e.target.value)}
            aria-label="Filter by warehouse"
            className="h-9 rounded-lg border border-[#DCE3E1] bg-white px-3 text-[12.5px] font-medium text-[#253746] focus:border-[#123E3A] focus:outline-none"
          >
            <option>All Warehouses</option>
            <option>Central Depot</option>
            <option>North Hub</option>
            <option>South Cold Store</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-4 py-3">SKU</th>
                <th className="px-3 py-3">Item</th>
                <th className="px-3 py-3">Warehouse</th>
                <th className="px-3 py-3">Capacity Fill</th>
                <th className="px-3 py-3 text-right">Cases</th>
                <th className="px-3 py-3 text-right">Reorder At</th>
                <th className="px-3 py-3">Batch Expiry</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {filtered.map((item) => {
                const status =
                  item.stockCases === 0
                    ? 'Out of Stock'
                    : item.stockCases <= item.reorderPoint
                      ? 'Low Stock'
                      : 'In Stock';
                const fillPct = Math.min(100, Math.round((item.stockCases / (item.reorderPoint * 3)) * 100));
                const barColor =
                  status === 'Out of Stock'
                    ? 'bg-[#B9382C]'
                    : status === 'Low Stock'
                      ? 'bg-[#E87524]'
                      : 'bg-[#1E756D]';
                return (
                  <tr key={item.id} className="hover:bg-[#F7FAF9]">
                    <td className="px-4 py-3.5 font-mono text-[12px] font-semibold text-[#123E3A]">
                      {item.sku}
                    </td>
                    <td className="px-3 py-3.5 font-medium text-[#253746]">{item.name}</td>
                    <td className="px-3 py-3.5 text-[#5A6B78]">{item.warehouse}</td>
                    <td className="px-3 py-3.5">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-[#E6ECEA]">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${fillPct}%` }} />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#253746]">
                      {item.stockCases}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#82929E]">
                      {item.reorderPoint}
                    </td>
                    <td className="px-3 py-3.5 text-[#5A6B78] tabular-nums">{item.expiryBatch}</td>
                    <td className="px-3 py-3.5 text-center">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustItem(item);
                          setDelta(25);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCE3E1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#123E3A] hover:bg-[#F3F6F5]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Adjust
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title="Adjust Stock Level"
        subtitle={adjustItem ? `${adjustItem.sku} · ${adjustItem.name}` : ''}
      >
        {adjustItem && (
          <form onSubmit={handleAdjust} className="space-y-4">
            <div className="rounded-xl border border-[#E2E8E6] bg-[#F9FBFA] p-3.5 text-[13px] text-[#5A6B78]">
              Current stock at <strong className="text-[#253746]">{adjustItem.warehouse}</strong>:{' '}
              <span className="font-mono font-bold text-[#123E3A]">{adjustItem.stockCases} cases</span>
            </div>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">
                Adjustment Delta (use negative numbers to deduct)
              </span>
              <input
                type="number"
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[14px] tabular-nums focus:border-[#123E3A] focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
              >
                Apply Adjustment
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
