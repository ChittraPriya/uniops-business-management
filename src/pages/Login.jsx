import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Info } from 'lucide-react';
import { BrandMark } from '../components/layout/Sidebar';
import { BRAND_ASSETS } from '../data/mockOperations';
import { useOperations } from '../context/OperationsContext';
import { isBackendConfigured } from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const { signInPreview } = useOperations();
  const [email, setEmail] = useState('priya.s@uniops.example');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your work email and password.');
      return;
    }
    setError('');
    signInPreview(email.trim());
    navigate('/');
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F3F6F5] lg:grid-cols-12">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#123E3A] p-10 text-white lg:col-span-6 lg:flex xl:p-14">
        <img
          src={BRAND_ASSETS.loginWarehouse}
          alt="Modern FMCG wholesale distribution center"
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
              <p className="font-display text-[22px] font-bold text-white tabular-nums">3</p>
              <p className="mt-0.5 text-[12px] text-white/70">Active Depots</p>
            </div>
            <div>
              <p className="font-display text-[22px] font-bold text-white tabular-nums">1,240+</p>
              <p className="mt-0.5 text-[12px] text-white/70">Wholesale SKUs</p>
            </div>
            <div>
              <p className="font-display text-[22px] font-bold text-white tabular-nums">98.4%</p>
              <p className="mt-0.5 text-[12px] text-white/70">On-Time Fill Rate</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[12px] text-white/60">
          UniOps · Unified Business Operations Platform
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
                  Frontend preview mode: no Express API is connected yet. Signing in
                  opens the interactive UI using local sample data.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block">
                <span className="text-[13px] font-medium text-[#253746]">Work email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3E1] bg-white px-3.5 text-[14px] text-[#253746] placeholder-[#82929E] focus:border-[#123E3A] focus:outline-none"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#253746]">Password</span>
                  <button
                    type="button"
                    onClick={() =>
                      setError('Password resets activate once your Express auth endpoint is connected.')
                    }
                    className="cursor-pointer text-[12px] font-medium text-[#123E3A] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="h-11 w-full rounded-lg border border-[#DCE3E1] bg-white pr-11 pl-3.5 text-[14px] text-[#253746] placeholder-[#82929E] focus:border-[#123E3A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#5A6B78] hover:text-[#253746]"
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
                  className="h-4 w-4 rounded border-[#CBD5D2] accent-[#123E3A]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              {error && (
                <p className="rounded-lg bg-[#FCEAEA] px-3 py-2 text-[12.5px] font-medium text-[#9C2F25]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#E87524] text-[14px] font-semibold text-white transition-colors hover:bg-[#D46517] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123E3A]"
              >
                <span>Open Operations Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[12px] text-[#5A6B78]">
            Configure <code className="font-mono text-[11.5px] text-[#123E3A]">VITE_API_BASE_URL</code> in{' '}
            <code className="font-mono text-[11.5px] text-[#123E3A]">.env</code> to connect live JWT auth.
          </p>
        </div>
      </div>
    </div>
  );
}
