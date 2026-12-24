import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Printer, RefreshCw, XCircle } from 'lucide-react';
import { getOrder, confirmOrder, updateOrderStatus } from '../services/orderService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import StatusBadge from '../components/ui/StatusBadge';

function money(v){ return `₹${Number(v||0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }
function fmtDate(d){ if(!d) return '-'; const dt=new Date(d); return Number.isNaN(dt.getTime())?'-':dt.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}); }

const NEXT_STATUSES = {
  CONFIRMED: ['PROCESSING','CANCELLED'],
  PROCESSING: ['PACKED','CANCELLED'],
  PACKED: ['SHIPPED','CANCELLED'],
  SHIPPED: ['DELIVERED'],
  PENDING: ['CANCELLED'],
  DRAFT: ['CANCELLED'],
};

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useOperations();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try { const data = await getOrder(id); setOrder(data); }
    catch (err) { setError(getApiErrorMessage(err, 'Unable to load order.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id]);

  const doConfirm = async () => {
    if (!order || busy) return;
    if (!window.confirm(`Confirm ${order.orderNumber}? This will deduct stock and generate a GST invoice.`)) return;
    setBusy('confirm');
    try { await confirmOrder(order._id); notify('Order confirmed and invoice generated'); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to confirm order.'), 'info'); }
    finally { setBusy(''); }
  };

  const doStatus = async (status) => {
    if (!order || busy) return;
    const reason = status === 'CANCELLED' ? window.prompt('Cancellation reason (optional):') || undefined : undefined;
    if (status === 'CANCELLED' && reason === undefined) return;
    setBusy(status);
    try { await updateOrderStatus(order._id, { status, ...(reason ? { cancellationReason: reason } : {}) }); notify(`Order marked ${status}`); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to update status.'), 'info'); }
    finally { setBusy(''); }
  };

  if (loading) return <div className="p-8 text-[13px] text-[#5A6B78]">Loading order...</div>;
  if (error) return (
    <div className="rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] p-6 text-[13px] text-[#9C2F25]">
      <p className="font-semibold">Could not load order</p><p className="mt-1">{error}</p>
      <button type="button" onClick={load} className="mt-3 cursor-pointer rounded-lg bg-white px-3 py-2 text-[12px] font-semibold text-[#9C2F25] border border-[#F2C7C3]">Retry</button>
    </div>
  );
  if (!order) return <div className="p-8 text-[13px] text-[#5A6B78]">Order not found. <Link to="/sales-orders" className="text-[#123E3A] underline">Back</Link></div>;

  const next = NEXT_STATUSES[order.status] || [];

  return (
    <div>
      <Link to="/sales-orders" className="no-print mb-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#5A6B78] hover:text-[#123E3A]">
        <ArrowLeft className="h-3.5 w-3.5" /><span>Sales Orders</span><span>/</span><span className="font-mono text-[#123E3A]">{order.orderNumber}</span>
      </Link>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[26px] font-bold tracking-[-0.02em] text-[#253746]">Order <span className="font-mono text-[24px]">{order.orderNumber}</span></h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-[13.5px] text-[#5A6B78]">Created {fmtDate(order.createdAt)} {order.customerId?.businessName ? `• ${order.customerId.businessName}` : ''}</p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <button type="button" onClick={load} disabled={!!busy} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className="h-3.5 w-3.5" />Refresh</button>
          <button type="button" onClick={() => window.print()} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"><Printer className="h-3.5 w-3.5" />Print</button>
          {(order.status === 'DRAFT' || order.status === 'PENDING') && (
            <button type="button" onClick={doConfirm} disabled={!!busy} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60"><CheckCircle2 className="h-4 w-4" />{busy==='confirm'?'Confirming...':'Confirm Order'}</button>
          )}
          {next.filter((s)=>s!=='CANCELLED').map((s) => (
            <button key={s} type="button" onClick={() => doStatus(s)} disabled={!!busy} className="cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49] disabled:opacity-60">{busy===s? 'Updating...' : `Mark ${s}`}</button>
          ))}
          {next.includes('CANCELLED') && (
            <button type="button" onClick={() => doStatus('CANCELLED')} disabled={!!busy} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#F2C7C3] bg-white px-3.5 py-2 text-[13px] font-medium text-[#B9382C] hover:bg-[#FCEAEA] disabled:opacity-60"><XCircle className="h-4 w-4" />Cancel</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-4">
          <h2 className="font-display text-[15px] font-bold text-[#253746]">Customer</h2>
          <dl className="mt-4 space-y-3 text-[13.5px]">
            <div><dt className="text-[12px] text-[#82929E]">Business</dt><dd className="font-semibold text-[#253746]">{order.customerId?.businessName || '—'}</dd></div>
            <div><dt className="text-[12px] text-[#82929E]">Contact</dt><dd className="text-[#253746]">{order.customerId?.contactPerson || '—'}</dd></div>
            <div><dt className="text-[12px] text-[#82929E]">Phone</dt><dd className="text-[#253746]">{order.customerId?.phone || '—'}</dd></div>
            <div><dt className="text-[12px] text-[#82929E]">Email</dt><dd className="text-[#253746]">{order.customerId?.email || '—'}</dd></div>
            <div><dt className="text-[12px] text-[#82929E]">GSTIN</dt><dd className="font-mono text-[12px] text-[#253746]">{order.customerId?.gstin || '—'}</dd></div>
          </dl>
          {order.invoiceId && (
            <div className="mt-5 rounded-lg border border-[#E2E8E6] bg-[#F9FBFA] p-3">
              <p className="text-[12px] font-semibold text-[#5A6B78]">Invoice</p>
              <p className="mt-1 font-mono text-[13px] font-semibold text-[#123E3A]">{order.invoiceId.invoiceNumber || order.invoiceId}</p>
              <p className="mt-1 text-[12px] text-[#5A6B78]">Payment: <span className="font-medium text-[#253746]">{order.invoiceId.paymentStatus || '—'}</span></p>
              {order.invoiceId.balanceDue != null && <p className="text-[12px] text-[#5A6B78]">Balance: <span className="font-mono text-[#253746]">{money(order.invoiceId.balanceDue)}</span></p>}
            </div>
          )}
        </section>

        <div className="space-y-5 lg:col-span-8">
          <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
            <div className="border-b border-[#E2E8E6] px-5 py-3.5"><h2 className="font-display text-[15px] font-bold text-[#253746]">Line Items</h2></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead><tr className="bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]"><th className="px-5 py-2.5">Item</th><th className="px-3 py-2.5">SKU</th><th className="px-3 py-2.5 text-right">Qty</th><th className="px-3 py-2.5 text-right">Rate</th><th className="px-3 py-2.5 text-right">GST</th><th className="px-5 py-2.5 text-right">Line Total</th></tr></thead>
                <tbody className="divide-y divide-[#F0F4F2]">
                  {(order.items || []).map((item, idx) => (
                    <tr key={item._id || idx}>
                      <td className="px-5 py-3 font-medium text-[#253746]">{item.productName}</td>
                      <td className="px-3 py-3 font-mono text-[12px] text-[#5A6B78]">{item.sku}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#253746]">{item.quantity}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-[#5A6B78]">{money(item.unitPrice)}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-[#5A6B78]">{Number(item.gstPercent||0)}%</td>
                      <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-[#253746]">{money(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
            <div className="p-5">
              <h2 className="font-display text-[15px] font-bold text-[#253746]">Order Summary</h2>
              <dl className="mt-4 space-y-2.5 text-[13.5px]">
                <div className="flex justify-between text-[#5A6B78]"><dt>Subtotal</dt><dd className="font-mono tabular-nums text-[#253746]">{money(order.subtotal)}</dd></div>
                <div className="flex justify-between text-[#5A6B78]"><dt>Discount</dt><dd className="font-mono tabular-nums text-[#253746]">- {money(order.discountTotal)}</dd></div>
                <div className="flex justify-between text-[#5A6B78]"><dt>Taxable</dt><dd className="font-mono tabular-nums text-[#253746]">{money(order.taxableTotal)}</dd></div>
                <div className="flex justify-between text-[#5A6B78]"><dt>GST</dt><dd className="font-mono tabular-nums text-[#253746]">{money(order.gstTotal)}</dd></div>
              </dl>
            </div>
            <div className="flex items-center justify-between bg-[#E3F3E9] px-5 py-3.5">
              <span className="font-display text-[15px] font-bold text-[#123E3A]">Grand Total</span>
              <span className="font-mono text-[20px] font-bold text-[#123E3A] tabular-nums">{money(order.grandTotal)}</span>
            </div>
          </section>

          {order.notes && <div className="rounded-xl border border-[#E2E8E6] bg-white p-4 text-[13px] text-[#5A6B78]"><span className="font-semibold text-[#253746]">Notes: </span>{order.notes}</div>}
        </div>
      </div>
    </div>
  );
}
