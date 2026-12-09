export default function SummaryCard({ label, icon, value, hint, hintClass = 'text-ink-3' }) {
  return (
    <div className="flex h-[104px] min-w-0 flex-1 flex-col gap-2.5 rounded-xl border border-line bg-white p-4 transition-shadow hover:shadow-[0_2px_8px_rgba(32,37,54,0.05)]">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-2">{label}</p>
        <img src={icon} alt="" className="size-4" />
      </div>
      <div className="flex items-baseline gap-3 whitespace-nowrap">
        <p className="text-[28px] font-semibold text-ink">{value}</p>
        <p className={`text-[11px] ${hintClass}`}>{hint}</p>
      </div>
    </div>
  );
}
