import { useEffect, useMemo, useState } from 'react';
import { icons } from '../assets/icons';
import { getT } from '../i18n';
import { Button, Card, FilterSelect } from './ui';

const COLORS = ['#5354d9', '#288261', '#9c701d', '#c5534b', '#63738b', '#0f766e'];

const fieldCls =
  'h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-[13px] text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft';

function SubjectModal({ open, subject, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', code: '', lecturer: '', semester: 'Fall 2026', color: '#5354d9' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      subject
        ? {
            name: subject.name || '',
            code: subject.code || '',
            lecturer: subject.lecturer || '',
            semester: subject.semester || 'Fall 2026',
            color: subject.color || '#5354d9',
          }
        : { name: '', code: '', lecturer: '', semester: 'Fall 2026', color: '#5354d9' },
    );
  }, [open, subject]);

  if (!open) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Subject name is required.');
    setSaving(true);
    setError('');
    try {
      await onSave(form, subject?.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-[460px] rounded-xl border border-line bg-white shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-base font-semibold text-ink">{subject ? 'Edit Subject' : 'Add Subject'}</h2>
          <button type="button" onClick={onClose} className="rounded-md px-2 text-lg text-ink-3 hover:bg-hover" aria-label="Close">×</button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4 px-6 py-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Subject Name <span className="text-high">*</span></span>
            <input className={fieldCls} value={form.name} onChange={set('name')} placeholder="e.g. Database Systems" autoFocus required />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">Course Code</span>
              <input className={fieldCls} value={form.code} onChange={set('code')} placeholder="e.g. IS204" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink">Semester</span>
              <input className={fieldCls} value={form.semester} onChange={set('semester')} placeholder="Fall 2026" />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Lecturer Name</span>
            <input className={fieldCls} value={form.lecturer} onChange={set('lecturer')} placeholder="e.g. Dr. Sarah Chen" />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Subject Color</span>
            <div className="flex gap-2.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`size-7 rounded-full border-2 transition-transform ${form.color === c ? 'scale-110 border-ink' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          {error && <p className="rounded-md bg-high-bg px-3 py-2 text-xs text-high">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : subject ? 'Save changes' : 'Add Subject'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MySubjectsPage({ subjects, tasks, lang = 'en', onSave, onDelete }) {
  const t = getT(lang).pages;
  const [search, setSearch] = useState('');
  const [semester, setSemester] = useState('');
  const [sortBy, setSortBy] = useState('alpha'); // 'alpha' | 'count'
  const [modal, setModal] = useState({ open: false, subject: null });

  const enriched = useMemo(() => {
    return subjects.map((s) => {
      const subTasks = tasks.filter((t) => t.subject_id === s.id);
      const completed = subTasks.filter((t) => t.status === 'completed').length;
      const total = subTasks.length;
      const rate = total ? Math.round((completed / total) * 100) : 0;
      return { ...s, total, completed, rate };
    });
  }, [subjects, tasks]);

  const semesters = useMemo(
    () => [...new Set(subjects.map((s) => s.semester).filter(Boolean))],
    [subjects],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enriched.filter((s) => {
      if (q && !`${s.name} ${s.code || ''}`.toLowerCase().includes(q)) return false;
      if (semester && s.semester !== semester) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === 'count' ? b.total - a.total : a.name.localeCompare(b.name),
    );
  }, [enriched, search, semester, sortBy]);

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex h-16 items-center justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-[26px] font-semibold text-ink">{t.subjectsTitle}</p>
          <p className="text-[13px] text-ink-2">{t.subjectsSub}</p>
        </div>
        <Button icon={icons.plus} onClick={() => setModal({ open: true, subject: null })}>{t.addSubject}</Button>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-9 w-[264px] items-center gap-[9px] rounded-lg border border-line bg-canvas px-3 focus-within:border-brand-line focus-within:ring-2 focus-within:ring-brand-soft">
            <img src={icons.search} alt="" className="size-4" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subjects or code..."
              className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-ink-3"
            />
          </label>
          <FilterSelect
            value={semester}
            onChange={setSemester}
            options={[{ value: '', label: 'All semesters' }, ...semesters.map((s) => ({ value: s, label: s }))]}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-ink-3">Sort by</span>
          <FilterSelect
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: 'alpha', label: 'Name: A–Z' },
              { value: 'count', label: 'Assignments: Most First' },
            ]}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <p className="text-sm font-semibold text-ink">No subjects found</p>
          <p className="text-xs text-ink-3">
            {subjects.length === 0
              ? 'Add your first university course to start organizing assignments.'
              : 'Try adjusting your search or semester filter.'}
          </p>
          {subjects.length === 0 && (
            <Button size="sm" className="mt-2" icon={icons.plus} onClick={() => setModal({ open: true, subject: null })}>
              Add Subject
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <Card key={s.id} className="flex flex-col justify-between gap-4 p-5 transition-shadow hover:shadow-[0_2px_10px_rgba(32,37,54,0.05)]">
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: s.color || '#5354d9' }} />
                    <span className="rounded bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-2">
                      {s.code || 'COURSE'}
                    </span>
                  </div>
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[10px] font-medium text-brand">
                    {s.semester || 'Fall 2026'}
                  </span>
                </div>

                <div>
                  <h3 className="text-[16px] font-semibold text-ink">{s.name}</h3>
                  <p className="mt-1 text-xs text-ink-2">{s.lecturer || 'Lecturer not assigned'}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-2">{s.completed} of {s.total} completed</span>
                  <span className="font-semibold text-ink">{s.rate}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-track">
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{ width: `${s.rate}%`, backgroundColor: s.color || '#5354d9' }}
                  />
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3 text-[11px]">
                  <span className="text-ink-3">{s.total} assignment{s.total === 1 ? '' : 's'}</span>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setModal({ open: true, subject: s })} className="text-ink-2 hover:text-brand hover:underline">Edit</button>
                    <button type="button" onClick={() => onDelete(s)} className="text-high hover:underline">Delete</button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SubjectModal
        open={modal.open}
        subject={modal.subject}
        onClose={() => setModal({ open: false, subject: null })}
        onSave={async (body, id) => {
          await onSave(body, id);
          setModal({ open: false, subject: null });
        }}
      />
    </main>
  );
}
