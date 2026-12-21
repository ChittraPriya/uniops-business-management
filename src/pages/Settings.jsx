import { useState } from 'react';
import { Bell, Building2, CheckCircle2, Plug, Save, Shield, Warehouse, XCircle } from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import { API_BASE_URL, checkBackendHealth } from '../services/api';
import PageHeader from '../components/ui/PageHeader';

const TABS = [
  { id: 'org', label: 'Organization', icon: Building2 },
  { id: 'warehouses', label: 'Warehouses', icon: Warehouse },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'api', label: 'API Integration', icon: Plug },
  { id: 'security', label: 'Security', icon: Shield },
];

export default function Settings() {
  const { notify } = useOperations();
  const [tab, setTab] = useState('org');
  const [org, setOrg] = useState({
    company: 'UniOps Wholesale Distribution',
    taxId: 'EIN 47-8291042',
    currency: 'USD ($)',
    timezone: 'America/Chicago (CST)',
    address: '2400 Industrial Pkwy, Austin, TX 78744',
  });
  const [notifPrefs, setNotifPrefs] = useState({
    lowStock: true,
    overdueInvoices: true,
    routeDelays: true,
    dailyDigest: false,
  });
  const [apiUrl, setApiUrl] = useState(API_BASE_URL || 'http://localhost:5000/api');
  const [healthState, setHealthState] = useState(null);
  const [testing, setTesting] = useState(false);

  const handleTestApi = async () => {
    setTesting(true);
    setHealthState(null);
    const result = await checkBackendHealth(apiUrl);
    setHealthState(result);
    setTesting(false);
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Configure workspace defaults, distribution hubs, alerts, and backend API connectivity."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="rounded-xl border border-[#E2E8E6] bg-white p-2 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-3 lg:self-start">
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#123E3A] text-white'
                      : 'text-[#5A6B78] hover:bg-[#F3F6F5] hover:text-[#253746]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="rounded-xl border border-[#E2E8E6] bg-white p-6 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-9">
          {tab === 'org' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                notify('Organization preferences saved in local preview');
              }}
              className="max-w-xl space-y-4"
            >
              <h2 className="font-display text-[17px] font-bold text-[#253746]">
                Organization Profile
              </h2>
              <label className="block">
                <span className="text-[12.5px] font-medium text-[#253746]">Company Name</span>
                <input
                  type="text"
                  value={org.company}
                  onChange={(e) => setOrg((o) => ({ ...o, company: e.target.value }))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[12.5px] font-medium text-[#253746]">Tax Registration ID</span>
                  <input
                    type="text"
                    value={org.taxId}
                    onChange={(e) => setOrg((o) => ({ ...o, taxId: e.target.value }))}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[13px] focus:border-[#123E3A] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[12.5px] font-medium text-[#253746]">Default Currency</span>
                  <select
                    value={org.currency}
                    onChange={(e) => setOrg((o) => ({ ...o, currency: e.target.value }))}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
                  >
                    <option>USD ($)</option>
                    <option>INR (₹)</option>
                    <option>EUR (€)</option>
                    <option>GBP (£)</option>
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="text-[12.5px] font-medium text-[#253746]">Headquarters Address</span>
                <input
                  type="text"
                  value={org.address}
                  onChange={(e) => setOrg((o) => ({ ...o, address: e.target.value }))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"
              >
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </button>
            </form>
          )}

          {tab === 'warehouses' && (
            <div className="space-y-4">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">
                Distribution Warehouses
              </h2>
              <div className="divide-y divide-[#EDF2F0] rounded-xl border border-[#E2E8E6]">
                {[
                  { name: 'Central Depot', code: 'WH-01', city: 'Austin, TX', bays: '12 loading bays' },
                  { name: 'North Hub', code: 'WH-02', city: 'Round Rock, TX', bays: '8 loading bays' },
                  { name: 'South Cold Store', code: 'WH-03', city: 'San Marcos, TX', bays: '6 refrigerated bays' },
                ].map((wh) => (
                  <div key={wh.code} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
                    <div>
                      <p className="font-semibold text-[#253746]">
                        {wh.name}{' '}
                        <span className="ml-1.5 font-mono text-[12px] text-[#82929E]">{wh.code}</span>
                      </p>
                      <p className="text-[12.5px] text-[#5A6B78]">
                        {wh.city} · {wh.bays}
                      </p>
                    </div>
                    <span className="rounded-md bg-[#E2F4EA] px-2.5 py-1 text-[12px] font-semibold text-[#1B6B41]">
                      Active Hub
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="max-w-xl space-y-4">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">
                Operational Alerts
              </h2>
              <div className="divide-y divide-[#EDF2F0]">
                {[
                  { key: 'lowStock', title: 'Low stock threshold warnings', desc: 'Alert warehouse leads when SKUs drop below reorder point.' },
                  { key: 'overdueInvoices', title: 'Overdue invoice reminders', desc: 'Notify finance when Net 30 accounts pass due dates.' },
                  { key: 'routeDelays', title: 'Dispatch route delays', desc: 'Highlight delayed deliveries on the regional schedule.' },
                  { key: 'dailyDigest', title: 'Morning operations summary', desc: 'Send daily order and stock snapshot at 7:30 AM.' },
                ].map((item) => (
                  <label key={item.key} className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="text-[13.5px] font-semibold text-[#253746]">{item.title}</p>
                      <p className="text-[12.5px] text-[#5A6B78]">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPrefs[item.key]}
                      onChange={() =>
                        setNotifPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className="h-4 w-4 shrink-0 accent-[#123E3A]"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => notify('Alert preferences updated locally')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"
              >
                <Save className="h-4 w-4" />
                <span>Save Preferences</span>
              </button>
            </div>
          )}

          {tab === 'api' && (
            <div className="max-w-xl space-y-4">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">
                MERN Backend Integration
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[#5A6B78]">
                This frontend uses Axios (<code className="font-mono text-[12px] text-[#123E3A]">src/services/api.js</code>)
                with Bearer token interceptors ready for your Express/MongoDB API. Configure{' '}
                <code className="font-mono text-[12px] text-[#123E3A]">VITE_API_BASE_URL</code> in{' '}
                <code className="font-mono text-[12px] text-[#123E3A]">.env</code> when your backend server is deployed.
              </p>

              <label className="block">
                <span className="text-[12.5px] font-medium text-[#253746]">Target API Base URL</span>
                <input
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[13px] focus:border-[#123E3A] focus:outline-none"
                />
              </label>

              <button
                type="button"
                disabled={testing}
                onClick={handleTestApi}
                className="cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49] disabled:opacity-60"
              >
                {testing ? 'Checking /health...' : 'Test /health Connection'}
              </button>

              {healthState && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-[13px] ${
                    healthState.ok
                      ? 'border-[#B7DFC7] bg-[#E2F4EA] text-[#1B6B41]'
                      : 'border-[#F2C7C3] bg-[#FCEAEA] text-[#9C2F25]'
                  }`}
                >
                  {healthState.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {healthState.ok
                        ? `Connected (HTTP ${healthState.status})`
                        : 'Backend not reachable'}
                    </p>
                    <p className="mt-0.5 text-[12.5px] opacity-90">{healthState.message}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <div className="max-w-xl space-y-4">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">
                Authentication &amp; Sessions
              </h2>
              <div className="rounded-xl border border-[#E2E8E6] bg-[#F9FBFA] p-4 text-[13.5px] leading-relaxed text-[#5A6B78]">
                <p className="font-semibold text-[#253746]">Client preview session</p>
                <p className="mt-1">
                  Production JWT authentication, password hashing, refresh tokens, and role-based
                  route guards should be enforced server-side in your Node/Express API once built.
                  The Axios interceptor already reads <code className="font-mono text-[12px] text-[#123E3A]">uniops_auth_token</code> from storage.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
