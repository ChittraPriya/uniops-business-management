import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Package,
  RefreshCw,
  Truck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDashboardMetrics } from '../services/dashboardService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';

const STATUS_COLORS = {
  DRAFT: 'bg-[#EEF2F1] text-[#5A6B78]',
  PENDING: 'bg-[#FFF4DB] text-[#A65A00]',
  CONFIRMED: 'bg-[#E7F2FF] text-[#1D5FA3]',
  PROCESSING: 'bg-[#EAF4F2] text-[#1E756D]',
  PACKED: 'bg-[#EAF4F2] text-[#1E756D]',
  SHIPPED: 'bg-[#F3EDFF] text-[#6D4CC2]',
  DELIVERED: 'bg-[#EAF7EE] text-[#1F7A45]',
  CANCELLED: 'bg-[#FCEAEA] text-[#B9382C]',
};

function formatINR(value) {
  const n = Number(value || 0);
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function shortDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { organization, user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardMetrics();
      setMetrics(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard metrics.'));
      setMetrics(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const chartData = useMemo(() => {
    return (metrics?.salesChartData || []).map((d) => ({
      ...d,
      label: shortDate(d.date),
    }));
  }, [metrics]);

  const statusRows = useMemo(() => {
    const entries = Object.entries(metrics?.statusBreakdown || {});
    return entries.sort((a, b) => b[1] - a[1]);
  }, [metrics]);

  const pendingOrders = useMemo(() => {
    const b = metrics?.statusBreakdown || {};
    return (b.PENDING || 0) + (b.DRAFT || 0) + (b.CONFIRMED || 0) + (b.PROCESSING || 0) + (b.PACKED || 0);
  }, [metrics]);

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        subtitle={`Live business overview${organization?.name ? ` for ${organization.name}` : ''}.`}
        actions={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#123E3A] hover:bg-[#F3F6F5] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {error && (
        <div className="mb-5 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">
          <p className="font-semibold">Could not load dashboard</p>
          <p className="mt-0.5">{error}</p>
          {user?.role === 'SUPER_ADMIN' && (
            <p className="mt-2 text-[12px] text-[#7A3B0E]">Super Admin: select an organization context (x-organization-id) to view tenant metrics.</p>
          )}
        </div>
      )}

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={IndianRupee} label="Total Sales" value={loading ? '—' : formatINR(metrics?.totalSales)} tone="teal" onClick={() => navigate('/sales-orders')} />
        <KpiCard icon={ClipboardList} label="Total Orders" value={loading ? '—' : (metrics?.totalOrders ?? 0)} tone="sky" onClick={() => navigate('/sales-orders')} />
        <KpiCard icon={Clock} label="Pending / In-Progress" value={loading ? '—' : pendingOrders} tone="amber" onClick={() => navigate('/sales-orders')} />
        <KpiCard icon={Users} label="Total Customers" value={loading ? '—' : (metrics?.totalCustomers ?? 0)} tone="green" onClick={() => navigate('/customers')} />
        <KpiCard icon={Package} label="Total Products" value={loading ? '—' : (metrics?.totalProducts ?? 0)} tone="teal" onClick={() => navigate('/products')} />
        <KpiCard icon={AlertTriangle} label="Low Stock Items" value={loading ? '—' : (metrics?.lowStockCount ?? 0)} tone="red" onClick={() => navigate('/inventory')} />
        <KpiCard icon={Truck} label="Pending Shipments" value={loading ? '—' : (metrics?.pendingShipments ?? 0)} tone="amber" onClick={() => navigate('/dispatch')} />
        <KpiCard icon={Boxes} label="Status Types" value={loading ? '—' : statusRows.length} tone="sky" />
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-bold text-[#253746]">
              Sales Trend <span className="font-sans text-[12.5px] font-normal text-[#5A6B78]">(Last 14 days)</span>
            </h2>
            <span className="text-[12px] text-[#5A6B78]">Confirmed/fulfilled order value</span>
          </div>
          <div className="h-[220px] w-full">
            {loading ? (
              <div className="flex h-full items-center justify-center text-[13px] text-[#5A6B78]">Loading chart...</div>
            ) : chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-[13px] text-[#5A6B78]">No sales data yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1E756D" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#1E756D" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EEEC" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#82929E' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#82929E' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8E6', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="sales" name="Sales" stroke="#1E756D" strokeWidth={2} fill="url(#fillSales)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-5">
          <h2 className="font-display text-[15px] font-bold text-[#253746]">Order Status Breakdown</h2>
          <div className="mt-4 space-y-2.5">
            {loading ? (
              <p className="text-[13px] text-[#5A6B78]">Loading...</p>
            ) : statusRows.length === 0 ? (
              <p className="text-[13px] text-[#5A6B78]">No orders yet.</p>
            ) : (
              statusRows.map(([status, count]) => (
                <div key={status} className="flex items-center justify-between gap-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_COLORS[status] || 'bg-[#EEF2F1] text-[#5A6B78]'}`}>
                    {status}
                  </span>
                  <span className="font-mono text-[13px] font-semibold text-[#253746] tabular-nums">{count}</span>
                </div>
              ))
            )}
          </div>

          <div className="mt-5 border-t border-[#EDF2F0] pt-4">
            <h3 className="text-[13px] font-semibold text-[#253746]">Low Stock (Top)</h3>
            <div className="mt-2 space-y-2">
              {(metrics?.lowStockProducts || []).length === 0 && !loading && (
                <p className="text-[12px] text-[#5A6B78]">No low-stock products.</p>
              )}
              {(metrics?.lowStockProducts || []).slice(0, 5).map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="truncate text-[#253746]">{p.name}</span>
                  <span className="shrink-0 font-mono text-[#B9382C] tabular-nums">{p.stockQuantity}/{p.minStockLevel}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex items-center justify-between border-b border-[#E2E8E6] px-5 py-4">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#253746]">Recent Orders</h2>
            <p className="mt-0.5 text-[12px] text-[#5A6B78]">Latest orders from your organization.</p>
          </div>
          <button type="button" onClick={() => navigate('/sales-orders')} className="cursor-pointer text-[13px] font-semibold text-[#123E3A] hover:underline">
            View all
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-5 py-3">Order #</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0] text-[13.5px]">
              {loading ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-[#5A6B78]">Loading recent orders...</td></tr>
              ) : (metrics?.recentOrders || []).length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-[#5A6B78]">No orders found. Create your first sales order to see activity here.</td></tr>
              ) : (
                (metrics.recentOrders || []).map((order) => (
                  <tr key={order._id} className="cursor-pointer hover:bg-[#F7FAF9]" onClick={() => navigate(`/sales-orders/${order._id}`)}>
                    <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-[#123E3A]">{order.orderNumber}</td>
                    <td className="px-3 py-3 text-[#253746]">{order.customerId?.businessName || '—'}</td>
                    <td className="px-3 py-3 text-[#5A6B78]">{shortDate(order.createdAt)}</td>
                    <td className="px-3 py-3"><StatusBadge status={order.status === 'CONFIRMED' ? 'Scheduled' : order.status === 'PROCESSING' || order.status === 'PACKED' || order.status === 'SHIPPED' ? 'In Progress' : order.status === 'DELIVERED' ? 'Delivered' : order.status === 'CANCELLED' ? 'Overdue' : order.status} /></td>
                    <td className="px-5 py-3 text-right font-mono font-medium text-[#253746] tabular-nums">{formatINR(order.grandTotal)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
