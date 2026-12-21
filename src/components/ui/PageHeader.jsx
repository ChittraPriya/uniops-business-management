export default function PageHeader({ title, subtitle, actions, illustration }) {
  return (
    <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[26px] leading-tight font-bold tracking-[-0.02em] text-[#253746]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[14px] text-[#5A6B78]">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 md:flex-nowrap md:shrink-0">
        {illustration && (
          <div className="hidden xl:block">
            <img
              src={illustration.src}
              alt={illustration.alt}
              referrerPolicy="no-referrer"
              className="h-20 w-auto mix-blend-multiply object-contain select-none"
            />
          </div>
        )}
        {actions}
      </div>
    </div>
  );
}
