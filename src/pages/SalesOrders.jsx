import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronRight, MapPin, Plus } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import { ORDER_CATEGORIES } from '../data/mockOperations';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';
import Avatar from '../components/ui/Avatar';
import CategoryIcon from '../components/ui/CategoryIcon';
import NewOrderModal from '../components/NewOrderModal';

const TABS = ['All', 'Scheduled', 'In Progress', 'Delivered', 'Overdue'];

export default function SalesOrders() {
  const navigate = useNavigate();
  const { orders, globalSearch } = useOperations();
  const [statusTab, setStatusTab] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusTab !== 'All' && order.status !== statusTab) return false;
      if (categoryFilter !== 'All Categories' && order.category !== categoryFilter) return false;
      if (q) {
        return (
          order.id.toLowerCase().includes(q) ||
          order.customer.toLowerCase().includes(q) ||
          order.region.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusTab, categoryFilter, globalSearch]);

  const totalValue = filtered.reduce((acc, o) => acc + o.amount, 0);

  return (
    <div>
      <PageHeader
        title="Sales Orders"
        subtitle={`Click any order row to inspect fulfillment checklists, line items, and invoice summaries. Showing $${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })} across ${filtered.length} orders.`}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold whitespace-nowrap text-white hover:bg-[#D46517]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>New Sales Order</span>
          </button>
        }
      />

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => {
              const active = statusTab === tab;
              const count =
                tab === 'All'
                  ? orders.length
                  : orders.filter((o) => o.status === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#123E3A] text-white'
                      : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-9 rounded-lg border border-[#DCE3E1] bg-white px-3 text-[12.5px] font-medium text-[#253746] focus:border-[#123E3A] focus:outline-none"
          >
            <option>All Categories</option>
            {ORDER_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-4 py-3">Order #</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Delivery Region</th>
                <th className="px-3 py-3">Window</th>
                <th className="px-3 py-3">Sales Rep</th>
                <th className="px-3 py-3 text-right">Order Value</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="w-10 px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0] text-[13.5px]">
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => navigate(`/sales-orders/${order.id}`)}
                  className="cursor-pointer transition-colors hover:bg-[#F3F8F6]"
                >
                  <td className="px-4 py-3.5 font-mono text-[12.5px] font-semibold text-[#123E3A]">
                    {order.id}
                  </td>
                  <td className="px-3 py-3.5 font-semibold text-[#253746]">{order.customer}</td>
                  <td className="px-3 py-3.5">
                    <span className="inline-flex items-center gap-1.5">
                      <CategoryIcon category={order.category} />
                      <span>{order.category}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#82929E]" />
                      {order.region}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap text-[#5A6B78] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#82929E]" />
                      {order.scheduled}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-2">
                      <Avatar src={order.repAvatar} name={order.rep} size="sm" />
                      <span>{order.rep}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono text-[13px] font-semibold text-[#253746] tabular-nums">
                    ${order.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-3 py-3.5 text-right text-[#82929E]">
                    <ChevronRight className="inline h-4 w-4" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <NewOrderModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
