import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { getT } from '../i18n';
import { exportBackupJson, importBackupJson, resetAllData } from '../utils/backup';
import { ensureNotificationPermission, sendTestNotification } from '../utils/notifications';
import { Button, Card } from './ui';

const fieldCls =
  'h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-[13px] text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft disabled:bg-canvas disabled:text-ink-2';

const THEMES = [
  { key: 'light', label: 'Light Mode', desc: 'Clean bright workspace', bg: 'bg-[#f7f8fa]', card: 'bg-white border-[#e7eaf0]', bar: 'bg-[#5354d9]' },
  { key: 'dark', label: 'Dark Mode', desc: 'Low-light comfort', bg: 'bg-[#181b26]', card: 'bg-[#232736] border-[#32384d]', bar: 'bg-[#7374e8]' },
  { key: 'system', label: 'System Default', desc: 'Match OS appearance', bg: 'bg-gradient-to-r from-[#f7f8fa] to-[#181b26]', card: 'bg-white/90 border-[#d2d7e2]', bar: 'bg-[#5354d9]' },
];

export default function SettingsPage({ lang = 'en', onThemeChange, onLangChange, onDataChanged }) {
  const t = getT(lang).settings;
  const fileInputRef = useRef(null);
  const [settings, setSettings] = useState(null);
  const [term, setTerm] = useState({ term_name: '', term_start: '', term_weeks: 16 });
  const [prefs, setPrefs] = useState({
    theme: 'light',
    language: lang,
    date_format: 'MMM D, YYYY',
    time_format: '12h',
    calendar_start_day: 'monday',
    default_sort: 'priority',
    notif_enabled: true,
    notif_hours_before: 24,
  });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const loadSettings = async () => {
    const s = await api.settings();
    setSettings(s);
    setTerm({
      term_name: s.term_name || 'Semester Gasal 2026',
      term_start: s.term_start || new Date().toISOString().slice(0, 10),
      term_weeks: s.term_weeks || 16,
    });
    setPrefs({
      theme: s.theme || 'light',
      language: s.language || lang,
      date_format: s.date_format || 'MMM D, YYYY',
      time_format: s.time_format || '12h',
      calendar_start_day: s.calendar_start_day || 'monday',
      default_sort: s.default_sort || 'priority',
      notif_enabled: s.notif_enabled !== undefined ? Boolean(s.notif_enabled) : true,
      notif_hours_before: s.notif_hours_before || 24,
    });
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const flash = (msg) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  if (!settings) {
    return (
      <main className="p-8">
        <Card className="p-8 text-center text-xs text-ink-3">Loading settings…</Card>
      </main>
    );
  }

  const savePrefs = async (nextPrefs) => {
    setPrefs(nextPrefs);
    if (nextPrefs.theme !== prefs.theme) onThemeChange?.(nextPrefs.theme);
    if (nextPrefs.language !== prefs.language) onLangChange?.(nextPrefs.language);
    try {
      if (nextPrefs.notif_enabled && !prefs.notif_enabled) {
        await ensureNotificationPermission();
      }
      await api.updatePreferences(nextPrefs);
      flash('Preferences saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const saveTerm = async (e) => {
    e.preventDefault();
    try {
      await api.updateTerm(term);
      await onDataChanged?.();
      flash('Academic term updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
      await loadSettings();
      await onDataChanged?.();
      flash('Backup imported.');
    } catch (err) {
      setError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    try {
      await resetAllData();
      setConfirmReset(false);
      await loadSettings();
      await onDataChanged?.();
      flash('All local data reset.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex h-16 items-center justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-[26px] font-semibold text-ink">{t.title}</p>
          <p className="text-[13px] text-ink-2">{t.sub}</p>
        </div>
        {notice && <span className="rounded-lg bg-done-bg px-3 py-1.5 text-xs font-medium text-done">{notice}</span>}
      </div>

      {error && <p className="rounded-lg bg-high-bg px-4 py-2.5 text-xs text-high">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Academic Term */}
        <Card className="flex flex-col gap-5 p-6">
          <div>
            <h2 className="text-sm font-semibold text-ink">{t.termTitle}</h2>
            <p className="mt-1 text-xs text-ink-3">{t.termSub}</p>
          </div>
          <form onSubmit={saveTerm} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">{t.termName}</span>
              <input
                className={fieldCls}
                value={term.term_name}
                onChange={(e) => setTerm({ ...term, term_name: e.target.value })}
                required
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink">{t.termStart}</span>
                <input
                  type="date"
                  className={fieldCls}
                  value={term.term_start}
                  onChange={(e) => setTerm({ ...term, term_start: e.target.value })}
                  required
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink">{t.termWeeks}</span>
                <input
                  type="number"
                  min={1}
                  max={52}
                  className={fieldCls}
                  value={term.term_weeks}
                  onChange={(e) => setTerm({ ...term, term_weeks: Number(e.target.value) })}
                  required
                />
              </label>
            </div>
            <div className="flex justify-end pt-1">
              <Button type="submit" size="sm">{t.save}</Button>
            </div>
          </form>
        </Card>

        {/* Appearance Settings */}
        <Card className="flex flex-col gap-5 p-6">
          <div>
            <h2 className="text-sm font-semibold text-ink">{t.appearance}</h2>
            <p className="mt-1 text-xs text-ink-3">{t.appearanceSub}</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {THEMES.map((item) => {
              const active = prefs.theme === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => savePrefs({ ...prefs, theme: item.key })}
                  className={`flex flex-col gap-2.5 rounded-xl border p-3 text-left transition-all ${
                    active ? 'border-brand bg-brand-soft/40 ring-2 ring-brand-soft' : 'border-line bg-white hover:bg-hover'
                  }`}
                >
                  <div className={`flex h-16 w-full flex-col justify-between rounded-lg p-2 ${item.bg}`}>
                    <div className={`h-2 w-10 rounded ${item.bar}`} />
                    <div className={`h-6 w-full rounded border ${item.card}`} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink">{item.label}</p>
                    <p className="text-[10px] text-ink-3">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* App Preferences */}
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="text-sm font-semibold text-ink">{t.prefs}</h2>
          <div className="grid grid-cols-2 gap-4">
            <label className="col-span-2 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">{t.language}</span>
              <select
                className={fieldCls}
                value={prefs.language}
                onChange={(e) => savePrefs({ ...prefs, language: e.target.value })}
              >
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">{t.dateFormat}</span>
              <select
                className={fieldCls}
                value={prefs.date_format}
                onChange={(e) => savePrefs({ ...prefs, date_format: e.target.value })}
              >
                <option value="MMM D, YYYY">Oct 21, 2026</option>
                <option value="DD/MM/YYYY">21/10/2026</option>
                <option value="YYYY-MM-DD">2026-10-21</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">{t.timeFormat}</span>
              <select
                className={fieldCls}
                value={prefs.time_format}
                onChange={(e) => savePrefs({ ...prefs, time_format: e.target.value })}
              >
                <option value="12h">12-hour (11:59 PM)</option>
                <option value="24h">24-hour (23:59)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">{t.startDay}</span>
              <select
                className={fieldCls}
                value={prefs.calendar_start_day}
                onChange={(e) => savePrefs({ ...prefs, calendar_start_day: e.target.value })}
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">{t.defaultSort}</span>
              <select
                className={fieldCls}
                value={prefs.default_sort}
                onChange={(e) => savePrefs({ ...prefs, default_sort: e.target.value })}
              >
                <option value="priority">Priority: Highest First</option>
                <option value="deadline">Deadline: Soonest First</option>
                <option value="recent">Recently Added</option>
              </select>
            </label>
          </div>
        </Card>

        {/* Local Notifications & Backup */}
        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">{t.notifTitle}</h2>
                <p className="mt-0.5 text-xs text-ink-3">{t.notifSub}</p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={prefs.notif_enabled}
                  onChange={(e) => savePrefs({ ...prefs, notif_enabled: e.target.checked })}
                  className="size-4 accent-brand"
                />
                {prefs.notif_enabled ? 'On' : 'Off'}
              </label>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex min-w-[180px] flex-1 flex-col gap-1.5">
                <span className="text-xs font-medium text-ink">{t.notifWindow}</span>
                <select
                  className={fieldCls}
                  value={prefs.notif_hours_before}
                  disabled={!prefs.notif_enabled}
                  onChange={(e) => savePrefs({ ...prefs, notif_hours_before: Number(e.target.value) })}
                >
                  <option value={3}>3 hours before</option>
                  <option value={12}>12 hours before</option>
                  <option value={24}>24 hours before (H-1)</option>
                  <option value={48}>48 hours before (H-2)</option>
                </select>
              </label>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const ok = await sendTestNotification(prefs.language);
                  if (ok) flash('Test notification sent.');
                  else setError('Notification permission was not granted.');
                }}
              >
                {t.testNotif}
              </Button>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <div>
              <h2 className="text-sm font-semibold text-ink">{t.backupTitle}</h2>
              <p className="mt-0.5 text-xs text-ink-3">{t.backupSub}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" size="sm" onClick={exportBackupJson}>
                {t.exportJson}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                {t.importJson}
              </Button>
              <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
              <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
                {t.resetData}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4" onMouseDown={() => setConfirmReset(false)}>
          <div className="w-full max-w-[400px] rounded-xl border border-line bg-white p-6 shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-ink">{t.resetTitle}</h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-2">{t.resetDesc}</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmReset(false)}>{t.cancel}</Button>
              <Button variant="danger" size="sm" onClick={handleReset}>{t.resetData}</Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
