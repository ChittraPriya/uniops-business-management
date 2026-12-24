import { useState } from 'react';
import { Building2, CheckCircle2, Plug, Shield, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { API_BASE_URL, checkBackendHealth, getApiErrorMessage, orgContext } from '../services/api.js';
import { getRoleLabel, ROLES } from '../utils/permissions.js';
import PageHeader from '../components/ui/PageHeader';

const TABS = [
  { id: 'account', label: 'Account', icon: Building2 },
  { id: 'api', label: 'API Connection', icon: Plug },
  { id: 'security', label: 'Security', icon: Shield },
];

export default function Settings() {
  const { user } = useAuth();
  const [tab, setTab] = useState('account');
  const [apiUrl, setApiUrl] = useState(API_BASE_URL || 'http://localhost:5000/api/v1');
  const [healthState, setHealthState] = useState(null);
  const [testing, setTesting] = useState(false);
  const [activeOrgId, setActiveOrgId] = useState(orgContext.get());
  const [orgMsg, setOrgMsg] = useState('');

  const handleTestApi = async () => {
    setTesting(true);
    setHealthState(null);
    try {
      const result = await checkBackendHealth(apiUrl);
      setHealthState(result);
    } catch (err) {
      setHealthState({ ok: false, status: null, message: getApiErrorMessage(err, 'Unable to reach backend endpoint.') });
    } finally {
      setTesting(false);
    }
  };

  const saveOrgContext = () => {
    const val = activeOrgId.trim();
    if (val) orgContext.set(val); else orgContext.clear();
    setOrgMsg(val ? 'Active organization context saved. Tenant-scoped requests will include x-organization-id.' : 'Active organization context cleared.');
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="View account context and verify backend API connectivity." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="rounded-xl border border-[#E2E8E6] bg-white p-2 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-3 lg:self-start">
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-[13.5px] font-medium whitespace-nowrap transition-colors ${tab === id ? 'bg-[#123E3A] text-white' : 'text-[#5A6B78] hover:bg-[#F3F6F5] hover:text-[#253746]'}`}>
                <Icon className="h-4 w-4 shrink-0" /><span>{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="rounded-xl border border-[#E2E8E6] bg-white p-6 shadow-[0_1px_2px_rgba(18,62,58,0.03)] lg:col-span-9">
          {tab === 'account' && (
            <div className="max-w-2xl space-y-5">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">Account & Organization Context</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Info label="Name" value={user?.name || '—'} />
                <Info label="Email" value={user?.email || '—'} />
                <Info label="Role" value={getRoleLabel(user?.role)} />
                <Info label="User ID" value={user?._id || user?.id || '—'} mono />
                <Info label="Organization ID" value={user?.organizationId || '—'} mono />
                <Info label="API Base URL" value={API_BASE_URL || '(not configured)'} mono />
              </div>

              {user?.role === ROLES.SUPER_ADMIN && (
                <div className="rounded-xl border border-[#E2E8E6] bg-[#F9FBFA] p-4">
                  <p className="text-[13.5px] font-semibold text-[#253746]">Super Admin tenant context</p>
                  <p className="mt-1 text-[12.5px] text-[#5A6B78]">Tenant-scoped backend routes require an organization context for SUPER_ADMIN. Set the target organization ID to send it as <code className="font-mono text-[12px]">x-organization-id</code>.</p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input value={activeOrgId} onChange={(e)=>{setActiveOrgId(e.target.value); setOrgMsg('');}} placeholder="Organization ObjectId" className="h-10 flex-1 rounded-lg border border-[#DCE3E1] bg-white px-3 font-mono text-[12.5px] focus:border-[#123E3A] focus:outline-none" />
                    <button type="button" onClick={saveOrgContext} className="cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49]">Save Context</button>
                  </div>
                  {orgMsg && <p className="mt-2 text-[12.5px] text-[#1B6B41]">{orgMsg}</p>}
                </div>
              )}

              <p className="text-[12.5px] text-[#5A6B78]">Organization profile editing is not wired to a backend settings endpoint in this phase. Displayed values come from the authenticated session.</p>
            </div>
          )}

          {tab === 'api' && (
            <div className="max-w-xl space-y-4">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">Backend API Connection</h2>
              <p className="text-[13.5px] leading-relaxed text-[#5A6B78]">Frontend uses Axios (<code className="font-mono text-[12px] text-[#123E3A]">src/services/api.js</code>) with Bearer token auth. Configure <code className="font-mono text-[12px] text-[#123E3A]">VITE_API_BASE_URL</code> in <code className="font-mono text-[12px] text-[#123E3A]">.env</code>.</p>
              <label className="block">
                <span className="text-[12.5px] font-medium text-[#253746]">API Base URL</span>
                <input type="url" value={apiUrl} onChange={(e)=>setApiUrl(e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 font-mono text-[13px] focus:border-[#123E3A] focus:outline-none" />
              </label>
              <button type="button" disabled={testing} onClick={handleTestApi} className="cursor-pointer rounded-lg bg-[#123E3A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49] disabled:opacity-60">{testing ? 'Checking /health...' : 'Test /health Connection'}</button>
              {healthState && (
                <div className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-[13px] ${healthState.ok ? 'border-[#B7DFC7] bg-[#E2F4EA] text-[#1B6B41]' : 'border-[#F2C7C3] bg-[#FCEAEA] text-[#9C2F25]'}`}>
                  {healthState.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                  <div><p className="font-semibold">{healthState.ok ? `Connected (HTTP ${healthState.status})` : 'Backend not reachable'}</p><p className="mt-0.5 text-[12.5px] opacity-90">{healthState.message}</p></div>
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <div className="max-w-xl space-y-4">
              <h2 className="font-display text-[17px] font-bold text-[#253746]">Authentication & Session</h2>
              <div className="rounded-xl border border-[#E2E8E6] bg-[#F9FBFA] p-4 text-[13.5px] leading-relaxed text-[#5A6B78] space-y-2">
                <p><span className="font-semibold text-[#253746]">Auth mode:</span> Real JWT Bearer auth via backend (<code className="font-mono text-[12px]">/api/v1/auth/login</code>, <code className="font-mono text-[12px]">/auth/me</code>).</p>
                <p><span className="font-semibold text-[#253746]">Session storage:</span> Token stored in local/session storage by "Remember me" choice. Logout clears local token and calls backend logout audit endpoint.</p>
                <p><span className="font-semibold text-[#253746]">Limitation:</span> JWTs are stateless; clearing local storage does not revoke an already-issued token before expiry. Use short-lived tokens + server-side revocation/refresh strategy for production hardening.</p>
                <p><span className="font-semibold text-[#253746]">RBAC:</span> Backend middleware is authoritative. Frontend route/nav guards are UX only.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Info({ label, value, mono }) {
  return (
    <div className="rounded-lg border border-[#EDF2F0] bg-[#F9FBFA] px-3.5 py-3">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#6B7C89]">{label}</p>
      <p className={`mt-1 text-[13px] text-[#253746] break-all ${mono ? 'font-mono text-[12px]' : 'font-medium'}`}>{value}</p>
    </div>
  );
}
