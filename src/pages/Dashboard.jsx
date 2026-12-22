import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Play,
  Plus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useOperations } from '../context/OperationsContext';
import { BRAND_ASSETS, FULFILLMENT_TREND, ORDER_CATEGORIES } from '../data/mockOperations';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Avatar from '../components/ui/Avatar';
import { formatINR } from '../utils/currency';
import CategoryIcon from '../components/ui/CategoryIcon';
import NewOrderModal from '../components/NewOrderModal';

const DONUT_COLORS = ['#123E3A', '#1E756D', '#4AA89E', '#E87524', '#C6D2CF'];

const STATUS_TABS = ['All Orders', 'Scheduled', 'In Progress', 'Delivered', 'Overdue'];

export default function Dashboard() {
  const navigate = useNavigate();
  const { orders, globalSearch } = useOperations();
  const [statusFilter, setStatusFilter] = useState('All Orders');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [repFilter, setRepFilter] = useState('All Reps');
  const [selectedIds, setSelectedIds] = useState(['SO-4826']);
  const [newOrderOpen, setNewOrderOpen] = useState(false);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      scheduled: orders.filter((o) => o.status === 'Scheduled').length,
      inProgress: orders.filter((o) => o.status === 'In Progress').length,
      delivered: orders.filter((o) => o.status === 'Delivered').length,
      overdue: orders.filter((o) => o.status === 'Overdue').length,
    };
  }, [orders]);

  const categoryBreakdown = useMemo(() => {
    const total = orders.length || 1;
    return ORDER_CATEGORIES.map((name, idx) => {
      const value = orders.filter((o) => o.category === name).length;
      return {
        name,
        value,
        pct: Math.round((value / total) * 100),
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
      };
    });
  }, [orders]);

  const reps = useMemo(() => {
    return ['All Reps', ...Array.from(new Set(orders.map((o) => o.rep)))];
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All Orders' && order.status !== statusFilter) return false;
      if (categoryFilter !== 'All Categories' && order.category !== categoryFilter) return false;
      if (repFilter !== 'All Reps' && order.rep !== repFilter) return false;
      if (query) {
        return (
          order.id.toLowerCase().includes(query) ||
          order.customer.toLowerCase().includes(query) ||
          order.category.toLowerCase().includes(query) ||
          order.region.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [orders, statusFilter, categoryFilter, repFilter, globalSearch]);

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllVisible = () => {
    const allVisibleSelected =
      filteredOrders.length > 0 && filteredOrders.every((o) => selectedIds.includes(o.id));
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredOrders.map((o) => o.id));
    }
  };

  const getTabCount = (tab) => {
    if (tab === 'All Orders') return counts.all;
    if (tab === 'Scheduled') return counts.scheduled;
    if (tab === 'In Progress') return counts.inProgress;
    if (tab === 'Delivered') return counts.delivered;
    return counts.overdue;
  };

  return (
    <div>
      <PageHeader
        title="Wholesale Orders"
        subtitle="Manage and track FMCG wholesale orders across your distribution hubs."
        illustration={{
          src: BRAND_ASSETS.heroIllustration,
          alt: 'Wholesale crates, checklist, and hand scanner',
        }}
        actions={
          <button
            type="button"
            onClick={() => setNewOrderOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold whitespace-nowrap text-white shadow-[0_1px_2px_rgba(232,117,36,0.28)] transition-colors hover:bg-[#D46517] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123E3A]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>New Order</span>
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          icon={ClipboardList}
          label="Total Orders"
          value={counts.all}
          tone="teal"
          onClick={() => setStatusFilter('All Orders')}
        />
        <KpiCard
          icon={Play}
          label="In Progress"
          value={counts.inProgress}
          tone="sky"
          onClick={() => setStatusFilter('In Progress')}
        />
        <KpiCard
          icon={CheckCircle2}
          label="Delivered"
          value={counts.delivered}
          tone="green"
          onClick={() => setStatusFilter('Delivered')}
        />
        <KpiCard
          icon={Clock}
          label="Scheduled"
          value={counts.scheduled}
          tone="amber"
          onClick={() => setStatusFilter('Scheduled')}
        />
        <KpiCard
          icon={AlertTriangle}
          label="Overdue"
          value={counts.overdue}
          tone="red"
          onClick={() => setStatusFilter('Overdue')}
        />
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-5">
          <h2 className="font-display text-[15px] font-bold text-[#253746]">
            Orders by Category
          </h2>
          <div className="mt-3 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-[180px] w-[180px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    strokeWidth={2}
                    stroke="#FFFFFF"
                  >
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} orders`, name]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8E6',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[26px] leading-none font-bold text-[#253746] tabular-nums">
                  {counts.all}
                </span>
                <span className="mt-1 text-[12px] font-medium text-[#5A6B78]">Orders</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {categoryBreakdown.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-3 text-[13px]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-[#253746]">{item.name}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[12.5px] font-medium text-[#253746] tabular-nums">
                    {item.value}{' '}
                    <span className="text-[#82929E]">({item.pct}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-[#253746]">
              Order Fulfillment Trend{' '}
              <span className="font-sans text-[12.5px] font-normal text-[#5A6B78]">
                (Last 14 Days)
              </span>
            </h2>
            <div className="flex items-center gap-4 text-[12px] font-medium text-[#5A6B78]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1E756D]" />
                Created
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#E87524]" />
                Delivered
              </span>
            </div>
          </div>

          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={FULFILLMENT_TREND} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E756D" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1E756D" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillDelivered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E87524" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#E87524" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EEEC" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#82929E' }}
                  axisLine={false}
                  tickLine={false}
                  interval={1}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#82929E' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8E6',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#1E756D"
                  strokeWidth={2}
                  fill="url(#fillCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="delivered"
                  name="Delivered"
                  stroke="#E87524"
                  strokeWidth={2}
                  fill="url(#fillDelivered)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter orders by status">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#123E3A] text-white'
                      : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'
                  }`}
                >
                  {tab} <span className="tabular-nums opacity-80">({getTabCount(tab)})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-9 rounded-lg border border-[#DCE3E1] bg-white px-3 text-[12.5px] font-medium text-[#253746] focus:border-[#123E3A] focus:outline-none"
            >
              <option>All Categories</option>
              {ORDER_CATEGORIES.map((cat) => (
                <option key={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={repFilter}
              onChange={(e) => setRepFilter(e.target.value)}
              aria-label="Filter by sales rep"
              className="h-9 rounded-lg border border-[#DCE3E1] bg-white px-3 text-[12.5px] font-medium text-[#253746] focus:border-[#123E3A] focus:outline-none"
            >
              {reps.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="w-11 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible orders"
                    checked={
                      filteredOrders.length > 0 &&
                      filteredOrders.every((o) => selectedIds.includes(o.id))
                    }
                    onChange={toggleAllVisible}
                    className="h-4 w-4 rounded border-[#CBD5D2] accent-[#123E3A]"
                  />
                </th>
                <th className="px-3 py-3">Order #</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Scheduled</th>
                <th className="px-3 py-3">Assigned Rep</th>
                <th className="px-3 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0] text-[13.5px]">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-[13.5px] text-[#5A6B78]">
                    No orders match your current filters. Clear a filter or create a new order.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isSelected = selectedIds.includes(order.id);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/sales-orders/${order.id}`)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#E6F2F0]/80 hover:bg-[#DDF0EC]' : 'hover:bg-[#F7FAF9]'
                      }`}
                    >
                      <td
                        className="px-4 py-3"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRow(order.id);
                        }}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select order ${order.id}`}
                          checked={isSelected}
                          onChange={() => {}}
                          className="h-4 w-4 rounded border-[#CBD5D2] accent-[#123E3A]"
                        />
                      </td>
                      <td className="px-3 py-3 font-mono text-[12.5px] font-semibold text-[#123E3A] tabular-nums">
                        {order.id}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#253746]">
                        {order.customer}
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1.5 text-[#253746]">
                          <CategoryIcon category={order.category} />
                          <span>{order.category}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[#5A6B78]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#82929E]" />
                          <span className="truncate">{order.region}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-[#5A6B78] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#82929E]" />
                          <span>{order.scheduled}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar src={order.repAvatar} name={order.rep} size="sm" />
                          <span className="truncate text-[#253746]">{order.rep}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[13px] font-medium text-[#253746] tabular-nums">
                        {formatINR(order.amount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <NewOrderModal open={newOrderOpen} onClose={() => setNewOrderOpen(false)} />
    </div>
  );
}
