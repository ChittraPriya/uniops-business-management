import { useMemo, useState } from 'react';
import { Building2, Mail, MapPin, Phone, Plus, ShieldAlert, Users, Wallet } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

const TABS = ['All', 'Active', 'Credit Hold', 'New'];

export default function Customers() {
  const { customers, addCustomer, globalSearch } = useOperations();
  const [statusTab, setStatusTab] = useState('All');
  const [selected, setSelected] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'Supermarket Chain',
    contact: '',
    email: '',
    phone: '',
    region: '',
    creditLimit: 50000,
  });

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusTab !== 'All' && c.status !== statusTab) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q) ||
          c.contact.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customers, statusTab, globalSearch]);

  const totalCredit = customers.reduce((s, c) => s + c.creditLimit, 0);
  const totalBalance = customers.reduce((s, c) => s + c.balanceDue, 0);
  const holds = customers.filter((c) => c.status === 'Credit Hold').length;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addCustomer({
      id: `CUS-${1049 + customers.length}`,
      name: form.name.trim(),
      type: form.type,
      contact: form.contact || 'Buyer Desk',
      email: form.email || 'orders@account.example',
      phone: form.phone || '+1 (512) 555-0100',
      region: form.region || 'Austin, TX',
      address: `${form.region || 'Austin, TX'}`,
      creditLimit: Number(form.creditLimit) || 50000,
      balanceDue: 0,
      totalOrders: 0,
      status: 'New',
      rep: 'Divya Natarajan',
    });
    setForm({
      name: '',
      type: 'Supermarket Chain',
      contact: '',
      email: '',
      phone: '',
      region: '',
      creditLimit: 50000,
    });
    setAddOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Manage wholesale retail accounts, credit limits, and regional sales ownership."
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>Add Customer</span>
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Users} label="Total Accounts" value={customers.length} tone="teal" />
        <KpiCard
          icon={Wallet}
          label="Open Receivables"
          value={`$${totalBalance.toLocaleString('en-US')}`}
          tone="amber"
        />
        <KpiCard
          icon={Building2}
          label="Approved Credit"
          value={`$${(totalCredit / 1000).toFixed(0)}k`}
          tone="sky"
        />
        <KpiCard icon={ShieldAlert} label="Credit Holds" value={holds} tone="red" />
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
          <table className="w-full min-w-[820px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-4 py-3">Account</th>
                <th className="px-3 py-3">Channel</th>
                <th className="px-3 py-3">Primary Contact</th>
                <th className="px-3 py-3">Region</th>
                <th className="px-3 py-3 text-right">Credit Limit</th>
                <th className="px-3 py-3 text-right">Balance Due</th>
                <th className="px-3 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="cursor-pointer transition-colors hover:bg-[#F6FAF9]"
                >
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[#253746]">{c.name}</p>
                    <p className="font-mono text-[11.5px] text-[#82929E]">{c.id}</p>
                  </td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{c.type}</td>
                  <td className="px-3 py-3.5 text-[#253746]">{c.contact}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{c.region}</td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#253746]">
                    ${c.creditLimit.toLocaleString('en-US')}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#253746]">
                    ${c.balanceDue.toLocaleString('en-US')}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#5A6B78]">
                    {c.totalOrders}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected ? `${selected.id} · ${selected.type}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-[13.5px]">
            <div className="flex items-center justify-between">
              <StatusBadge status={selected.status} />
              <span className="text-[#5A6B78]">Account Rep: <strong className="text-[#253746]">{selected.rep}</strong></span>
            </div>
            <div className="space-y-2 rounded-xl border border-[#E2E8E6] bg-[#F9FBFA] p-4">
              <p className="flex items-center gap-2 text-[#253746]">
                <MapPin className="h-4 w-4 text-[#5A6B78]" /> {selected.address}
              </p>
              <p className="flex items-center gap-2 text-[#253746]">
                <Mail className="h-4 w-4 text-[#5A6B78]" /> {selected.email}
              </p>
              <p className="flex items-center gap-2 text-[#253746]">
                <Phone className="h-4 w-4 text-[#5A6B78]" /> {selected.phone}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E2E8E6] p-3.5">
                <p className="text-[12px] text-[#5A6B78]">Credit Limit</p>
                <p className="mt-1 font-mono text-[18px] font-bold text-[#123E3A] tabular-nums">
                  ${selected.creditLimit.toLocaleString('en-US')}
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8E6] p-3.5">
                <p className="text-[12px] text-[#5A6B78]">Balance Due</p>
                <p className="mt-1 font-mono text-[18px] font-bold text-[#E87524] tabular-nums">
                  ${selected.balanceDue.toLocaleString('en-US')}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Wholesale Customer"
        subtitle="Create a buyer account record in local preview state."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Business Name</span>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Riverside Market Group"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Channel Type</span>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none"
              >
                <option>Supermarket Chain</option>
                <option>Hypermarket</option>
                <option>Convenience Chain</option>
                <option>Pharmacy &amp; Wellness</option>
                <option>Sub-Distributor</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Credit Limit ($)</span>
              <input
                type="number"
                value={form.creditLimit}
                onChange={(e) => setForm((f) => ({ ...f, creditLimit: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] tabular-nums focus:border-[#123E3A] focus:outline-none"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Primary Contact</span>
              <input
                type="text"
                value={form.contact}
                onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Region</span>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
                placeholder="Austin South, TX"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none"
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
              Save Customer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
