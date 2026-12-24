import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, FileText, Printer, RefreshCw } from 'lucide-react';
import { listInvoices, getPrintableInvoice, recordPayment } from '../services/invoiceService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

function money(v){ return `₹${Number(v||0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }
function fmtDate(d){ if(!d) return '-'; const dt=new Date(d); return Number.isNaN(dt.getTime())?'-':dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }

export default function Invoices() {
  const { notify } = useOperations();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusTab, setStatusTab] = useState('');
  const [preview, setPreview] = useState(null);
  const [printData, setPrintData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [payAmount, setPayAmount] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = { limit: 100 };
      if (statusTab) params.paymentStatus = statusTab;
      const res = await listInvoices(params);
      setRows(res.data || []); setMeta(res.meta || null);
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to load invoices.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [statusTab]);

  const totals = useMemo(() => ({
    total: rows.reduce((s,i)=>s+Number(i.grandTotal||0),0),
    collected: rows.reduce((s,i)=>s+Number(i.amountPaid||0),0),
    pending: rows.filter((i)=>i.paymentStatus==='UNPAID' || i.paymentStatus==='PARTIALLY_PAID').reduce((s,i)=>s+Number(i.balanceDue||0),0),
    overdue: rows.filter((i)=>i.paymentStatus==='OVERDUE').reduce((s,i)=>s+Number(i.balanceDue||0),0),
  }), [rows]);

  const openPreview = async (inv) => {
    setPreview(inv); setPrintData(null); setPayAmount(String(inv.balanceDue ?? ''));
    try { const d = await getPrintableInvoice(inv._id); setPrintData(d); } catch { /* show basic */ }
  };

  const doPay = async () => {
    if (!preview || busy) return;
    const amount = Number(payAmount);
    if (!amount || amount <= 0) { notify('Enter a valid payment amount.', 'info'); return; }
    setBusy(true);
    try {
      await recordPayment(preview._id, { amount });
      notify('Payment recorded');
      setPreview(null);
      await load();
    } catch (err) { notify(getApiErrorMessage(err, 'Unable to record payment.'), 'info'); }
    finally { setBusy(false); }
  };

  const inv = printData?.invoice || preview;
  const seller = printData?.seller;

  return (
    <div>
      <PageHeader title="Invoices" subtitle="Track GST invoices, receivables, and payment status." actions={
        <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
      } />
      {error && <div className="mb-4 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}
      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={FileText} label="Total Invoiced" value={loading ? '—' : money(totals.total)} tone="teal" />
        <KpiCard icon={CheckCircle2} label="Collected" value={loading ? '—' : money(totals.collected)} tone="green" />
        <KpiCard icon={Clock} label="Outstanding" value={loading ? '—' : money(totals.pending)} tone="amber" />
        <KpiCard icon={AlertCircle} label="Overdue" value={loading ? '—' : money(totals.overdue)} tone="red" />
      </div>
      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8E6] px-4 py-3.5">
          {[['','All'],['UNPAID','Unpaid'],['PARTIALLY_PAID','Partially Paid'],['PAID','Paid'],['OVERDUE','Overdue'],['VOID','Void']].map(([v,l]) => (
            <button key={v||'all'} type="button" onClick={()=>setStatusTab(v)} className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-semibold ${statusTab===v ? 'bg-[#123E3A] text-white' : 'border border-[#E2E8E6] bg-white text-[#253746] hover:bg-[#F3F6F5]'}`}>{l}</button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-[13.5px]">
            <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
              <th className="px-4 py-3">Invoice #</th><th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Issued</th><th className="px-3 py-3">Due</th><th className="px-3 py-3 text-right">Total</th><th className="px-3 py-3 text-right">Balance</th><th className="px-4 py-3 text-center">Status</th>
            </tr></thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {loading ? <tr><td colSpan={8} className="px-4 py-10 text-center text-[#5A6B78]">Loading invoices...</td></tr>
              : rows.length === 0 ? <tr><td colSpan={8} className="px-4 py-10 text-center text-[#5A6B78]">No invoices found. Invoices are generated when orders are confirmed.</td></tr>
              : rows.map((r) => (
                <tr key={r._id} onClick={()=>openPreview(r)} className="cursor-pointer hover:bg-[#F7FAF9]">
                  <td className="px-4 py-3.5 font-mono text-[12.5px] font-semibold text-[#123E3A]">{r.invoiceNumber}</td>
                  <td className="px-3 py-3.5 font-mono text-[12px] text-[#5A6B78]">{r.orderId?.orderNumber || '—'}</td>
                  <td className="px-3 py-3.5 font-semibold text-[#253746]">{r.customerSnapshot?.businessName || '—'}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{fmtDate(r.issuedAt)}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{fmtDate(r.dueDate)}</td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#253746]">{money(r.grandTotal)}</td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#253746]">{money(r.balanceDue)}</td>
                  <td className="px-4 py-3.5 text-center"><StatusBadge status={r.paymentStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {meta && <div className="border-t border-[#EDF2F0] px-4 py-2.5 text-[12px] text-[#5A6B78]">Showing {rows.length} of {meta.total} invoices</div>}
      </section>

      <Modal open={Boolean(preview)} onClose={()=>setPreview(null)} title={inv ? `Invoice ${inv.invoiceNumber || ''}` : ''} subtitle={inv ? `${inv.customerSnapshot?.businessName || ''}` : ''}>
        {inv && (
          <div className="space-y-4">
            <div className="flex items-center justify-between"><StatusBadge status={inv.paymentStatus} /><span className="text-[12.5px] text-[#5A6B78]">Due {fmtDate(inv.dueDate)}</span></div>
            {seller && <div className="rounded-lg border border-[#EDF2F0] bg-[#F9FBFA] p-3 text-[12.5px] text-[#5A6B78]"><p className="font-semibold text-[#253746]">{seller.name}</p><p>GSTIN: <span className="font-mono">{seller.gstin || '—'}</span></p></div>}
            <div className="overflow-hidden rounded-xl border border-[#E2E8E6]">
              <div className="space-y-2.5 bg-white p-4 text-[13.5px]">
                <div className="flex justify-between text-[#5A6B78]"><span>Subtotal</span><span className="font-mono text-[#253746]">{money(inv.subtotal)}</span></div>
                <div className="flex justify-between text-[#5A6B78]"><span>Discount</span><span className="font-mono text-[#253746]">- {money(inv.discountTotal)}</span></div>
                <div className="flex justify-between text-[#5A6B78]"><span>CGST</span><span className="font-mono text-[#253746]">{money(inv.cgstTotal)}</span></div>
                <div className="flex justify-between text-[#5A6B78]"><span>SGST</span><span className="font-mono text-[#253746]">{money(inv.sgstTotal)}</span></div>
                <div className="flex justify-between text-[#5A6B78]"><span>IGST</span><span className="font-mono text-[#253746]">{money(inv.igstTotal)}</span></div>
                <div className="flex justify-between text-[#5A6B78]"><span>Paid</span><span className="font-mono text-[#253746]">{money(inv.amountPaid)}</span></div>
              </div>
              <div className="flex items-center justify-between bg-[#E3F3E9] px-4 py-3">
                <span className="font-display text-[14px] font-bold text-[#123E3A]">Balance Due</span>
                <span className="font-mono text-[19px] font-bold text-[#123E3A] tabular-nums">{money(inv.balanceDue)}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-end justify-end gap-2">
              {inv.paymentStatus !== 'PAID' && inv.paymentStatus !== 'VOID' && (
                <div className="flex items-end gap-2 mr-auto">
                  <label className="block"><span className="text-[11px] text-[#5A6B78]">Payment amount (₹)</span><input type="number" min="1" step="0.01" value={payAmount} onChange={(e)=>setPayAmount(e.target.value)} className="mt-1 h-9 w-36 rounded-lg border border-[#DCE3E1] px-2 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none" /></label>
                  <button type="button" disabled={busy} onClick={doPay} className="h-9 cursor-pointer rounded-lg bg-[#E87524] px-4 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{busy?'Saving...':'Record Payment'}</button>
                </div>
              )}
              <button type="button" onClick={() => window.print()} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"><Printer className="h-4 w-4" />Print</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
