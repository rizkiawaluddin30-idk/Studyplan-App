export default function SummaryCard({ label, icon, value, hint, hintClass = 'text-ink-3' }) {
  return (
    <div className="flex min-h-[104px] min-w-0 flex-1 flex-col justify-between gap-2.5 overflow-hidden rounded-xl border border-line bg-white p-4 transition-shadow hover:shadow-[0_2px_8px_rgba(32,37,54,0.05)]">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-ink-2">{label}</p>
        <img src={icon} alt="" className="size-4 shrink-0" />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <p className="text-[28px] font-semibold text-ink">{value}</p>
        <p className={`text-[11px] leading-tight ${hintClass}`}>{hint}</p>
      </div>
    </div>
  );
}
