const TONE_MAP = {
  teal: { bg: 'bg-[#E6F2F0]', text: 'text-[#123E3A]' },
  sky: { bg: 'bg-[#E4F4F5]', text: 'text-[#1C7C74]' },
  green: { bg: 'bg-[#E4F5EC]', text: 'text-[#1B7F4B]' },
  amber: { bg: 'bg-[#FDF0E2]', text: 'text-[#C96416]' },
  red: { bg: 'bg-[#FCEAEA]', text: 'text-[#B9382C]' },
};

export default function KpiCard({ icon: Icon, label, value, tone = 'teal', hint, onClick }) {
  const palette = TONE_MAP[tone] || TONE_MAP.teal;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full items-center gap-3.5 rounded-xl border border-[#E2E8E6] bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(18,62,58,0.03)] transition-colors ${
        onClick ? 'cursor-pointer hover:border-[#C7D6D2] hover:bg-[#FCFDFD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123E3A]' : ''
      }`}
    >
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${palette.bg} ${palette.text}`}>
        {Icon && <Icon className="h-5 w-5" strokeWidth={2} />}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[12px] font-medium text-[#5A6B78]">{label}</p>
        <p className="mt-0.5 font-display text-[22px] leading-tight font-bold text-[#253746] tabular-nums">
          {value}
        </p>
        {hint && (
          <p className="mt-0.5 truncate text-[11px] text-[#82929E]">{hint}</p>
        )}
      </div>
    </Wrapper>
  );
}
