import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, FileText, Printer } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

const TABS = ['All', 'Paid', 'Sent', 'Overdue', 'Draft'];

export default function Invoices() {
  const { invoices, markInvoicePaid, globalSearch } = useOperations();
  const [statusTab, setStatusTab] = useState('All');
  const [preview, setPreview] = useState(null);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusTab !== 'All' && inv.status !== statusTab) return false;
      if (q) {
        return (
          inv.id.toLowerCase().includes(q) ||
          inv.customer.toLowerCase().includes(q) ||
          inv.orderId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [invoices, statusTab, globalSearch]);

  const totalInvoiced = invoices.reduce((s, i) => s + i.total, 0);
  const collected = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.total, 0);
  const pending = invoices.filter((i) => i.status === 'Sent').reduce((s, i) => s + i.total, 0);
  const overdue = invoices.filter((i) => i.status === 'Overdue').reduce((s, i) => s + i.total, 0);

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="Track wholesale billing, net-30 receivables, and payment settlement status."
      />

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={FileText}
          label="Total Invoiced"
          value={`$${Math.round(totalInvoiced).toLocaleString('en-US')}`}
          tone="teal"
        />
        <KpiCard
          icon={CheckCircle2}
          label="Collected"
          value={`$${Math.round(collected).toLocaleString('en-US')}`}
          tone="green"
        />
        <KpiCard
          icon={Clock}
          label="Pending (Net 30)"
          value={`$${Math.round(pending).toLocaleString('en-US')}`}
          tone="sky"
        />
        <KpiCard
          icon={AlertCircle}
          label="Overdue"
          value={`$${Math.round(overdue).toLocaleString('en-US')}`}
          tone="red"
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8E6] px-4 py-3.5">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                statusTab === tab
                  ? 'bg-[#123E3A] text-white'
                  : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-3 py-3">Order #</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Issued</th>
                <th className="px-3 py-3">Due Date</th>
                <th className="px-3 py-3">Terms</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {filtered.map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => setPreview(inv)}
                  className="cursor-pointer hover:bg-[#F7FAF9]"
                >
                  <td className="px-4 py-3.5 font-mono text-[12.5px] font-semibold text-[#123E3A]">
                    {inv.id}
                  </td>
                  <td className="px-3 py-3.5 font-mono text-[12.5px] text-[#5A6B78]">{inv.orderId}</td>
                  <td className="px-3 py-3.5 font-semibold text-[#253746]">{inv.customer}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78] tabular-nums">{inv.issueDate}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78] tabular-nums">{inv.dueDate}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{inv.method}</td>
                  <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#253746]">
                    ${inv.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <StatusBadge status={inv.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview ? `Invoice ${preview.id}` : ''}
        subtitle={preview ? `${preview.customer} · Ref ${preview.orderId}` : ''}
      >
        {preview && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={preview.status} />
              <span className="text-[12.5px] text-[#5A6B78]">Due {preview.dueDate}</span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E8E6]">
              <div className="space-y-2.5 bg-white p-4 text-[13.5px]">
                <div className="flex justify-between text-[#5A6B78]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-[#253746]">
                    ${preview.subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-[#5A6B78]">
                  <span>Sales Tax</span>
                  <span className="font-mono tabular-nums text-[#253746]">
                    ${preview.tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-[#E3F3E9] px-4 py-3">
                <span className="font-display text-[14px] font-bold text-[#123E3A]">Amount Due</span>
                <span className="font-mono text-[19px] font-bold text-[#123E3A] tabular-nums">
                  ${preview.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>
              {preview.status !== 'Paid' && (
                <button
                  type="button"
                  onClick={() => {
                    markInvoicePaid(preview.id);
                    setPreview((p) => (p ? { ...p, status: 'Paid' } : null));
                  }}
                  className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
                >
                  Mark as Paid
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
