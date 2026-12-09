import { icons } from '../assets/icons';

export function Button({ variant = 'primary', size = 'md', icon, children, className = '', ...props }) {
  const sizes = { md: 'h-10 px-4', sm: 'h-8 px-3' };
  const variants = {
    primary: 'border-brand bg-brand text-white hover:bg-brand-600 active:bg-brand-600/90',
    secondary: 'border-line bg-white text-ink-2 hover:bg-hover',
    danger: 'border-high-bg bg-high-bg text-high hover:border-high/30',
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg border text-[13px] transition-colors disabled:opacity-60 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {icon && <img src={icon} alt="" className="size-4" />}
      {children}
    </button>
  );
}

const PRIORITY = {
  high: { label: 'High', cls: 'bg-high-bg text-high', dot: 'bg-high' },
  medium: { label: 'Medium', cls: 'bg-medium-bg text-medium', dot: 'bg-medium' },
  low: { label: 'Low', cls: 'bg-low-bg text-low', dot: 'bg-low' },
};

export function PriorityBadge({ level }) {
  if (level === 'completed') {
    return (
      <span className="inline-flex items-center gap-[5px] rounded-md bg-done-bg px-2 py-1 text-[11px] text-done">
        <img src={icons.check} alt="" className="size-3" />
        Completed
      </span>
    );
  }
  const p = PRIORITY[level] || PRIORITY.low;
  return (
    <span className={`inline-flex items-center gap-[5px] rounded-md px-2 py-1 text-[11px] ${p.cls}`}>
      <span className={`size-[5px] rounded-[3px] ${p.dot}`} />
      {p.label}
    </span>
  );
}

export function FilterSelect({ value, onChange, options }) {
  return (
    <div className="relative shrink-0">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[30px] max-w-[170px] cursor-pointer appearance-none truncate whitespace-nowrap rounded-md border border-line bg-white pr-7 pl-2.5 text-[11px] text-ink-2 outline-none hover:bg-hover focus:border-brand-line"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <img src={icons.chevronDown} alt="" className="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2" />
    </div>
  );
}

export function ProgressIndicator({ value }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-track">
      <div className="h-2 rounded-full bg-brand transition-all duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}

export function Card({ className = '', children }) {
  return <section className={`rounded-xl border border-line bg-white ${className}`}>{children}</section>;
}
