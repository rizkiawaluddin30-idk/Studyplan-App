import { icons } from '../assets/icons';
import { getT } from '../i18n';

const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: icons.dashboard },
  { key: 'tasks', label: 'My Tasks', icon: icons.circleCheckNav, countKey: 'active' },
  { key: 'calendar', label: 'Calendar', icon: icons.calendar },
  { key: 'subjects', label: 'My Subjects', icon: icons.bookOpen, countKey: 'subjects' },
  { key: 'statistics', label: 'Statistics', icon: icons.statistics },
];

export function NavItem({ item, active, count, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-[42px] w-full items-center gap-[11px] rounded-lg px-3 text-left text-[13px] transition-colors ${
        active ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-2 hover:bg-hover'
      }`}
    >
      <img src={item.icon} alt="" className={`size-[18px] shrink-0 ${active && item.key !== 'dashboard' ? 'opacity-100' : ''}`} />
      <span className="flex-1">{item.label}</span>
      {count != null && <span className="text-[11px] font-normal text-ink-3">{count}</span>}
    </button>
  );
}

export default function Sidebar({ page, lang = 'en', open = false, onClose, onNavigate, counts, term }) {
  const t = getT(lang).nav;
  const labels = { dashboard: t.dashboard, tasks: t.tasks, calendar: t.calendar, subjects: t.subjects, statistics: t.statistics };
  const go = (key) => {
    onNavigate(key);
    onClose?.();
  };
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink/30 md:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex h-screen w-[224px] shrink-0 flex-col justify-between border-r border-line bg-sidebar px-4 pt-[26px] pb-6 transition-transform md:sticky md:top-0 md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex flex-col gap-9">
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex size-8 items-center justify-center rounded-[9px] bg-brand">
            <img src={icons.logoBook} alt="" className="size-[19px]" />
          </div>
          <span className="text-[19px] text-ink">Studyplan</span>
        </div>

        <nav className="flex flex-col gap-[5px]">
          <p className="mb-[3px] text-[10px] font-semibold text-ink-3">{t.workspace}</p>
          {NAV.map((item) => (
            <NavItem
              key={item.key}
              item={{ ...item, label: labels[item.key] || item.label }}
              active={page === item.key}
              count={item.countKey ? counts[item.countKey] : null}
              onClick={() => go(item.key)}
            />
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-5">
        {term && (
          <div className="flex flex-col gap-2 rounded-lg border border-line bg-white p-3.5">
            <div className="flex items-center gap-[7px]">
              <img src={icons.graduationCap} alt="" className="size-4" />
              <span className="text-xs text-ink">{term.name === 'Fall semester 2026' ? 'Semester Gasal 2026' : term.name}</span>
            </div>
            <p className="text-[11px] text-ink-3">
              Week {term.week} of {term.weeks} · {counts.subjects} subjects
            </p>
          </div>
        )}
        <p className="text-[11px] text-ink-3">{t.footer}</p>
      </div>
      </aside>
    </>
  );
}
