import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Info, LoaderCircle } from 'lucide-react';
import { BrandMark } from '../components/layout/Sidebar';
import { useAuth } from '../context/AuthContext.jsx';
import { isBackendConfigured, getApiErrorMessage } from '../services/api.js';
import { getDefaultRouteForRole } from '../utils/permissions.js';

const WAREHOUSE_IMAGE =
  'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=80';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading, user, authError, setAuthError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authError) setError(authError);
  }, [authError]);

  if (!isLoading && isAuthenticated && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Please enter your work email and password.');
      return;
    }
    if (!isBackendConfigured) {
      setError('Backend API is not configured. Set VITE_API_BASE_URL in the frontend .env file.');
      return;
    }
    setError('');
    setAuthError(null);
    setSubmitting(true);
    try {
      const session = await login({ email: cleanEmail, password, remember });
      const from = location.state?.from?.pathname;
      const target = from && from !== '/login' ? from : getDefaultRouteForRole(session?.user?.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F3F6F5] lg:grid-cols-12">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#123E3A] p-10 text-white lg:col-span-6 lg:flex xl:p-14">
        <img
          src={WAREHOUSE_IMAGE}
          alt="FMCG wholesale distribution center"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#123E3A] via-[#123E3A]/75 to-[#123E3A]/60"
        />
        <div className="relative z-10">
          <BrandMark light />
        </div>
        <div className="relative z-10 max-w-lg">
          <h1 className="font-display text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-white [text-wrap:balance]">
            Unified control across orders, inventory, and regional dispatch.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/80">
            Built for FMCG wholesale teams coordinating supermarkets, pharmacies,
            cold-chain vans, and multi-warehouse replenishment from a single platform.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <p className="font-display text-[22px] font-bold text-white tabular-nums">Multi-tenant</p>
              <p className="mt-0.5 text-[12px] text-white/70">Org-isolated data</p>
            </div>
            <div>
              <p className="font-display text-[22px] font-bold text-white tabular-nums">Role-based</p>
              <p className="mt-0.5 text-[12px] text-white/70">Secure access control</p>
            </div>
            <div>
              <p className="font-display text-[22px] font-bold text-white tabular-nums">GST-ready</p>
              <p className="mt-0.5 text-[12px] text-white/70">Indian FMCG workflows</p>
            </div>
          </div>
        </div>
        <p className="relative z-10 text-[12px] text-white/60">
          UniOps - Unified Business Operations Platform
        </p>
      </div>

      <div className="flex flex-col items-center justify-center px-5 py-10 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <BrandMark light={false} />
          </div>
          <div className="rounded-2xl border border-[#E2E8E6] bg-white p-7 shadow-[0_1px_3px_rgba(18,62,58,0.04)] sm:p-8">
            <h2 className="font-display text-[24px] font-bold tracking-[-0.02em] text-[#253746]">
              Sign in to UniOps
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[#5A6B78]">
              Access your wholesale operations workspace.
            </p>

            {!isBackendConfigured && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F3D2B6] bg-[#FDF0E6] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#7A3B0E]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E87524]" />
                <span>
                  Backend API is not configured. Set <code className="font-mono">VITE_API_BASE_URL</code> to your
                  Express server (for example <code className="font-mono">http://localhost:5000/api/v1</code>) and restart Vite.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <label className="block">
                <span className="text-[13px] font-medium text-[#253746]">Work email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="username"
                  autoFocus
                  disabled={submitting}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3E1] bg-white px-3.5 text-[14px] text-[#253746] placeholder-[#82929E] focus:border-[#123E3A] focus:outline-none disabled:bg-[#F7FAF9]"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#253746]">Password</span>
                </div>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    disabled={submitting}
                    className="h-11 w-full rounded-lg border border-[#DCE3E1] bg-white pr-11 pl-3.5 text-[14px] text-[#253746] placeholder-[#82929E] focus:border-[#123E3A] focus:outline-none disabled:bg-[#F7FAF9]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    disabled={submitting}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#5A6B78] hover:text-[#253746] disabled:opacity-50"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#5A6B78]">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  disabled={submitting}
                  className="h-4 w-4 rounded border-[#CBD5D2] accent-[#123E3A]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              {error && (
                <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] font-medium text-[#9C2F25]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#E87524] text-[14px] font-semibold text-white transition-colors hover:bg-[#D46517] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123E3A] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[12px] text-[#5A6B78]">
            Use your organization credentials. Contact your administrator for access.
          </p>
        </div>
      </div>
    </div>
  );
}
