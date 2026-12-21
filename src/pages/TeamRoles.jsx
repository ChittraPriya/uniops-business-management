import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import Avatar from '../components/ui/Avatar';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

const PERM_KEYS = [
  { key: 'orders', label: 'Sales Orders' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'dispatch', label: 'Dispatch' },
  { key: 'settings', label: 'Settings' },
];

export default function TeamRoles() {
  const { team, rolePermissions, inviteMember, toggleRolePermission } = useOperations();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'Sales Rep',
    department: 'Key Accounts',
    location: 'Central Depot',
  });

  const handleInvite = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    inviteMember({
      id: `usr-${Date.now()}`,
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      department: form.department,
      location: form.location,
      lastActive: 'Invite pending',
      status: 'Invited',
      avatar: null,
    });
    setForm({ name: '', email: '', role: 'Sales Rep', department: 'Key Accounts', location: 'Central Depot' });
    setInviteOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team & Roles"
        subtitle="Manage staff accounts and role-based permissions across depots."
        actions={
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            <span>Invite Member</span>
          </button>
        }
      />

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="border-b border-[#E2E8E6] px-5 py-3.5">
          <h2 className="font-display text-[15px] font-bold text-[#253746]">
            Team Directory ({team.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-5 py-3">Member</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Department</th>
                <th className="px-3 py-3">Primary Hub</th>
                <th className="px-3 py-3">Activity</th>
                <th className="px-5 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {team.map((member) => (
                <tr key={member.id} className="hover:bg-[#F7FAF9]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar src={member.avatar} name={member.name} size="md" />
                      <div>
                        <p className="font-semibold text-[#253746]">{member.name}</p>
                        <p className="text-[12px] text-[#82929E]">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 font-medium text-[#123E3A]">{member.role}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{member.department}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{member.location}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{member.lastActive}</td>
                  <td className="px-5 py-3.5 text-center">
                    <StatusBadge status={member.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="border-b border-[#E2E8E6] px-5 py-3.5">
          <h2 className="font-display text-[15px] font-bold text-[#253746]">
            Role Permission Matrix
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5A6B78]">
            Click checkboxes to preview RBAC access rules before wiring backend middleware.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
                <th className="px-5 py-3">Role</th>
                {PERM_KEYS.map((p) => (
                  <th key={p.key} className="px-3 py-3 text-center">
                    {p.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {rolePermissions.map((entry) => (
                <tr key={entry.role} className="hover:bg-[#F9FBFA]">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#253746]">{entry.role}</p>
                    <p className="text-[12px] text-[#82929E]">{entry.description}</p>
                  </td>
                  {PERM_KEYS.map((p) => {
                    const enabled = entry.permissions[p.key];
                    return (
                      <td key={p.key} className="px-3 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleRolePermission(entry.role, p.key)}
                          aria-label={`Toggle ${p.label} permission for ${entry.role}`}
                          className={`mx-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors ${
                            enabled
                              ? 'bg-[#1E756D] text-white'
                              : 'border border-[#CBD5D2] bg-white hover:bg-[#F3F6F5]'
                          }`}
                        >
                          {enabled && <Check className="h-3.5 w-3.5" strokeWidth={2.6} />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        subtitle="Add a staff entry to the preview directory."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Full Name</span>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Work Email</span>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Role</span>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none"
              >
                {rolePermissions.map((r) => (
                  <option key={r.role}>{r.role}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Primary Hub</span>
              <select
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none"
              >
                <option>Central Depot</option>
                <option>North Hub</option>
                <option>South Cold Store</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
            >
              Send Invite
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
