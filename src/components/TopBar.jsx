import { useEffect, useRef, useState } from 'react';
import { icons } from '../assets/icons';
import { getT } from '../i18n';

export default function TopBar({ title, lang = 'en', search, onSearch, onNavigate, onMenuClick, notifications = [] }) {
  const t = getT(lang).topbar;
  const inputRef = useRef(null);
  const [menu, setMenu] = useState(null); // 'notif' | null

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white px-4 md:h-20 md:px-8">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onMenuClick} className="flex size-9 items-center justify-center rounded-lg border border-line text-ink-2 hover:bg-hover md:hidden" aria-label="Open menu">
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M3 5h14M3 10h14M3 15h14" /></svg>
        </button>
        <h1 className="text-base font-semibold text-ink md:text-lg">{title}</h1>
      </div>
      <div className="flex items-center gap-3 md:gap-4">
        <label className="hidden h-9 w-[240px] items-center gap-[9px] rounded-lg border border-line bg-canvas px-3 focus-within:border-brand-line focus-within:ring-2 focus-within:ring-brand-soft sm:flex lg:w-[280px]">
          <img src={icons.search} alt="" className="size-4" />
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t.search}
            className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-ink-3"
          />
          <span className="text-[11px] text-ink-3">Ctrl K</span>
        </label>

        <div className="relative">
          <button type="button" onClick={() => setMenu(menu === 'notif' ? null : 'notif')} className="relative block h-8 w-7 rounded-md hover:bg-hover" aria-label="Notifications">
            <img src={icons.notifications} alt="" className="h-8 w-7" />
          </button>
          {menu === 'notif' && (
            <div className="absolute right-0 top-10 w-72 rounded-xl border border-line bg-white p-2 shadow-lg">
              <p className="px-2 py-1.5 text-xs font-semibold text-ink">Notifications</p>
              {notifications.length === 0 && <p className="px-2 py-2 text-xs text-ink-3">You're all caught up.</p>}
              {notifications.map((n) => (
                <div key={n.id} className="rounded-lg px-2 py-2 hover:bg-hover">
                  <p className="text-xs text-ink">{n.title}</p>
                  <p className="text-[11px] text-high">{n.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setMenu(null);
            onNavigate?.('settings');
          }}
          className="flex size-9 items-center justify-center rounded-lg border border-line text-ink-2 hover:bg-hover"
          aria-label={t.settings}
          title={t.settings}
        >
          <img src={icons.settings} alt="" className="size-4" />
        </button>
      </div>
    </header>
  );
}
