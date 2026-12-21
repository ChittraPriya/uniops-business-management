import { CheckCircle2, Info, X } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';

export default function Toast() {
  const { toast, dismissToast } = useOperations();
  if (!toast) return null;

  const isInfo = toast.tone === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed right-5 bottom-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-[#E2E8E6] bg-[#123E3A] px-4 py-3 text-[13px] font-medium text-white shadow-lg"
    >
      {isInfo ? (
        <Info className="h-4 w-4 shrink-0 text-[#E87524]" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#69D4B8]" />
      )}
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="cursor-pointer rounded p-0.5 text-white/70 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
