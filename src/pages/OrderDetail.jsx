import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Droplets,
  Flag,
  MapPin,
  MessageSquarePlus,
  Pencil,
  Plus,
  Printer,
  UserCheck,
} from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import StatusBadge from '../components/ui/StatusBadge';
import Avatar from '../components/ui/Avatar';

const DETAIL_TABS = ['Overview', 'Checklist', 'Items', 'Invoice', 'Activity'];

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    orders,
    updateOrderStatus,
    toggleOrderChecklist,
    addOrderNote,
    notify,
  } = useOperations();

  const order = orders.find((o) => o.id === id) || orders[0];
  const [activeTab, setActiveTab] = useState('Overview');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');

  if (!order) {
    return (
      <div className="rounded-xl border border-[#E2E8E6] bg-white p-10 text-center">
        <p className="text-[#5A6B78]">Order not found.</p>
        <button
          type="button"
          onClick={() => navigate('/sales-orders')}
          className="mt-4 cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white"
        >
          Back to Sales Orders
        </button>
      </div>
    );
  }

  const completedSteps = order.checklist.filter((c) => c.done).length;
  const totalSteps = order.checklist.length || 1;
  const progressPct = Math.round((completedSteps / totalSteps) * 100);

  const subtotal = order.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const tax = subtotal * order.taxRate;
  const grandTotal = subtotal + tax + order.deliveryFee;

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addOrderNote(order.id, noteText);
    setNoteText('');
    setNoteOpen(false);
  };

  return (
    <div>
      <Link
        to="/sales-orders"
        className="no-print mb-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#5A6B78] hover:text-[#123E3A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Sales Orders</span>
        <span aria-hidden="true">/</span>
        <span className="font-mono text-[#123E3A]">{order.id}</span>
      </Link>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[26px] leading-tight font-bold tracking-[-0.02em] text-[#253746]">
              Sales Order <span className="font-mono text-[24px]">{order.id}</span>
            </h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-[13.5px] text-[#5A6B78]">
            {order.customer} · {order.category} · Scheduled: {order.scheduled}, {order.scheduledWindow}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => notify(`Editing ${order.id} opens in full MERN workflow`)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Add Note</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() =>
              updateOrderStatus(
                order.id,
                order.status === 'Delivered' ? 'In Progress' : 'Delivered'
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{order.status === 'Delivered' ? 'Reopen Order' : 'Complete Order'}</span>
          </button>
        </div>
      </div>

      <div className="no-print mb-5 flex flex-wrap items-center gap-1 border-b border-[#DCE3E1]">
        {DETAIL_TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`cursor-pointer rounded-t-lg px-5 py-2.5 text-[13.5px] font-semibold transition-colors ${
                active
                  ? 'bg-[#123E3A] text-white'
                  : 'text-[#5A6B78] hover:bg-white/60 hover:text-[#253746]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {(activeTab === 'Overview' || activeTab === 'Activity') && (
          <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-3">
            <h2 className="font-display text-[15px] font-bold text-[#253746]">Order Details</h2>
            <dl className="mt-4 space-y-4 text-[13.5px]">
              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5A6B78]" />
                <div>
                  <dt className="text-[12px] text-[#82929E]">Customer</dt>
                  <dd className="font-semibold text-[#253746]">{order.customer}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5A6B78]" />
                <div>
                  <dt className="text-[12px] text-[#82929E]">Delivery Address</dt>
                  <dd className="font-medium text-[#253746]">{order.address}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-[#5A6B78]" />
                <div>
                  <dt className="text-[12px] text-[#82929E]">Product Category</dt>
                  <dd className="font-semibold text-[#253746]">{order.category}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5A6B78]" />
                <div>
                  <dt className="text-[12px] text-[#82929E]">Assigned Rep</dt>
                  <dd className="mt-1 flex items-center gap-2 font-semibold text-[#253746]">
                    <Avatar src={order.repAvatar} name={order.rep} size="sm" />
                    <span>{order.rep}</span>
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Flag className="mt-0.5 h-4 w-4 shrink-0 text-[#E87524]" />
                <div>
                  <dt className="text-[12px] text-[#82929E]">Priority</dt>
                  <dd className="mt-1">
                    <StatusBadge status={order.priority} />
                  </dd>
                </div>
              </div>
            </dl>
          </section>
        )}

        <div
          className={`space-y-5 ${
            activeTab === 'Overview'
              ? 'lg:col-span-5'
              : activeTab === 'Checklist' || activeTab === 'Items' || activeTab === 'Invoice'
                ? 'lg:col-span-12'
                : 'lg:col-span-9'
          }`}
        >
          {(activeTab === 'Overview' || activeTab === 'Checklist') && (
            <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-bold text-[#253746]">
                  Fulfillment Checklist
                </h2>
                <span className="text-[12.5px] font-medium text-[#5A6B78] tabular-nums">
                  {completedSteps} of {totalSteps} completed
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E6ECEA]">
                <div
                  className="h-full rounded-full bg-[#1E756D] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <ul className="mt-4 divide-y divide-[#F0F4F2]">
                {order.checklist.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggleOrderChecklist(order.id, item.id)}
                      className="flex w-full cursor-pointer items-center gap-3 py-2.5 text-left transition-colors hover:bg-[#F8FBFA]"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                          item.done
                            ? 'bg-[#1E756D] text-white'
                            : 'border border-[#C9D4D1] bg-white'
                        }`}
                      >
                        {item.done && <Check className="h-3.5 w-3.5" strokeWidth={2.6} />}
                      </span>
                      <span
                        className={`text-[13.5px] ${
                          item.done ? 'text-[#5A6B78] line-through' : 'font-medium text-[#253746]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(activeTab === 'Overview' || activeTab === 'Items') && (
            <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
              <div className="flex items-center justify-between border-b border-[#E2E8E6] px-5 py-3.5">
                <h2 className="font-display text-[15px] font-bold text-[#253746]">
                  Line Items ({order.items.length})
                </h2>
                <button
                  type="button"
                  onClick={() => notify('Line item edits save to API once backend is connected')}
                  className="no-print inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCE3E1] px-2.5 py-1 text-[12px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add SKU</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                      <th className="px-5 py-2.5">Item</th>
                      <th className="px-3 py-2.5">SKU</th>
                      <th className="px-3 py-2.5 text-right">Qty</th>
                      <th className="px-3 py-2.5 text-right">Unit Price</th>
                      <th className="px-5 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F2]">
                    {order.items.map((item) => (
                      <tr key={item.sku}>
                        <td className="px-5 py-3 font-medium text-[#253746]">{item.name}</td>
                        <td className="px-3 py-3 font-mono text-[12px] text-[#5A6B78]">{item.sku}</td>
                        <td className="px-3 py-3 text-right tabular-nums text-[#253746]">{item.qty}</td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[#5A6B78]">
                          ${item.unitPrice.toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-[#253746]">
                          ${(item.qty * item.unitPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {(activeTab === 'Overview' || activeTab === 'Invoice' || activeTab === 'Activity') && (
          <div className={`space-y-5 ${activeTab === 'Overview' ? 'lg:col-span-4' : 'lg:col-span-12'}`}>
            {(activeTab === 'Overview' || activeTab === 'Invoice') && (
              <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
                <div className="p-5">
                  <h2 className="font-display text-[15px] font-bold text-[#253746]">
                    Invoice Summary
                  </h2>
                  <dl className="mt-4 space-y-2.5 text-[13.5px]">
                    <div className="flex justify-between gap-2 text-[#5A6B78]">
                      <dt>Products ({order.items.length} SKUs)</dt>
                      <dd className="font-mono font-medium text-[#253746] tabular-nums">
                        ${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 text-[#5A6B78]">
                      <dt>Regional Delivery Fee</dt>
                      <dd className="font-mono font-medium text-[#253746] tabular-nums">
                        ${order.deliveryFee.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 border-t border-[#E6ECEA] pt-2.5 font-semibold text-[#253746]">
                      <dt>Subtotal</dt>
                      <dd className="font-mono tabular-nums">
                        ${(subtotal + order.deliveryFee).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 text-[#5A6B78]">
                      <dt>Tax (8.25%)</dt>
                      <dd className="font-mono font-medium text-[#253746] tabular-nums">
                        ${tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex items-center justify-between bg-[#E3F3E9] px-5 py-3.5">
                  <span className="font-display text-[15px] font-bold text-[#123E3A]">Total</span>
                  <span className="font-mono text-[20px] font-bold text-[#123E3A] tabular-nums">
                    ${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </section>
            )}

            {(activeTab === 'Overview' || activeTab === 'Activity') && (
              <section className="rounded-xl border border-[#E2E8E6] bg-white p-5 shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[15px] font-bold text-[#253746]">Notes</h2>
                  <button
                    type="button"
                    onClick={() => setNoteOpen((prev) => !prev)}
                    className="no-print inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCE3E1] px-2.5 py-1 text-[12px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Note</span>
                  </button>
                </div>

                {noteOpen && (
                  <form onSubmit={handleSaveNote} className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Write delivery instructions or warehouse remarks..."
                      className="w-full rounded-lg border border-[#DCE3E1] p-2.5 text-[13px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setNoteOpen(false)}
                        className="cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-medium text-[#5A6B78] hover:bg-[#F3F6F5]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="cursor-pointer rounded-md bg-[#123E3A] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#184E49]"
                      >
                        Save Note
                      </button>
                    </div>
                  </form>
                )}

                <div className="mt-3 space-y-3">
                  {order.notes.length === 0 ? (
                    <p className="rounded-lg bg-[#F6F8F7] px-3.5 py-3 text-[13px] text-[#5A6B78]">
                      No notes recorded for this sales order yet.
                    </p>
                  ) : (
                    order.notes.map((note) => (
                      <div key={note.id} className="rounded-lg bg-[#F6F8F7] px-3.5 py-3">
                        <p className="text-[13px] leading-relaxed text-[#253746]">{note.text}</p>
                        <p className="mt-1.5 text-[11.5px] text-[#82929E]">
                          {note.author} · {note.time}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
