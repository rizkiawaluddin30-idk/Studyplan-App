import { useMemo, useState } from 'react';
import { Button, Card, PriorityBadge } from './ui';

const DIFF_POINTS = { low: 7, medium: 13, high: 20 };
const DIFF_LABELS = { low: 'Easy', medium: 'Medium', high: 'Hard' };

function computePreview(form) {
  const deadline = new Date(`${form.date}T${form.time || '23:59'}`);
  const now = new Date();
  const hoursLeft = (deadline - now) / 3600000;
  const days = Math.max(hoursLeft / 24, 0);
  const hours = Number(form.estimated_hours) || 0;
  const weight = Number(form.weight_percent) || 0;

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const urgency = 40 * clamp(1 - days / 14);
  const workload = 20 * clamp(hours / 6);
  const difficulty = DIFF_POINTS[form.difficulty] ?? 13;
  const importance = 20 * clamp(weight / 25);

  const score = Math.min(100, Math.round(urgency + workload + difficulty + importance));
  const level = score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low';
  const daysInt = Math.round(days);
  const dueText = daysInt <= 0 ? 'Due today' : `Due in ${daysInt} day${daysInt === 1 ? '' : 's'}`;
  const reason = `${dueText}, with ${hours} hour${hours === 1 ? '' : 's'} of work, ${DIFF_LABELS[form.difficulty].toLowerCase()} difficulty, and ${weight}% of your subject grade at stake.`;

  return { score, level, deadline, reason };
}

const inputCls =
  'h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-[13px] text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft';

export default function AddTaskPage({ subjects, onCancel, onSave }) {
  const defaultDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const [form, setForm] = useState({
    title: '',
    subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
    description: '',
    date: defaultDate,
    time: '23:59',
    estimated_hours: 3,
    difficulty: 'high',
    weight_percent: 25,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const preview = useMemo(() => computePreview(form), [form]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        title: form.title.trim(),
        subject_id: Number(form.subject_id),
        description: form.description.trim() || null,
        deadline: new Date(`${form.date}T${form.time || '23:59'}`).toISOString(),
        estimated_hours: Number(form.estimated_hours),
        difficulty: form.difficulty,
        weight_percent: Number(form.weight_percent),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const previewDate = isNaN(preview.deadline)
    ? '–'
    : `${preview.deadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${preview.deadline.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <p className="text-[26px] font-semibold text-ink">Add New Task</p>
        <p className="text-[13px] text-ink-2">Add an assignment and let Studyplan help you prioritize it.</p>
      </div>

      <div className="flex items-start gap-6">
        <Card className="min-w-0 flex-1 overflow-hidden">
          <form onSubmit={submit}>
            <div className="flex flex-col gap-5 p-6">
              <label className="flex flex-col gap-2">
                <span className="text-xs font-medium text-ink">
                  Task Title <span className="text-high">*</span>
                </span>
                <input
                  className={inputCls}
                  value={form.title}
                  onChange={set('title')}
                  placeholder="e.g. Database Design Report"
                  autoFocus
                  required
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs font-medium text-ink">Subject</span>
                <select className={inputCls} value={form.subject_id} onChange={set('subject_id')} required>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs font-medium text-ink">Description</span>
                <textarea
                  rows={3}
                  className="w-full rounded-lg border border-line-strong bg-white p-3 text-[13px] leading-relaxed text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft"
                  value={form.description}
                  onChange={set('description')}
                  placeholder="Design the database schema, create an ER diagram, and document normalization decisions..."
                />
              </label>

              <div className="grid grid-cols-2 gap-5">
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink">Deadline date</span>
                  <input type="date" className={inputCls} value={form.date} onChange={set('date')} required />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink">Deadline time</span>
                  <input type="time" className={inputCls} value={form.time} onChange={set('time')} required />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink">Estimated Duration (hours)</span>
                  <div className="flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-white px-3 focus-within:border-brand-line focus-within:ring-2 focus-within:ring-brand-soft">
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none"
                      value={form.estimated_hours}
                      onChange={set('estimated_hours')}
                      required
                    />
                    <span className="text-xs text-ink-3">hours</span>
                  </div>
                </label>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink">Difficulty</span>
                  <div className="flex h-10 gap-[3px] rounded-lg border border-line-strong p-[3px]">
                    {[
                      { value: 'low', label: 'Easy' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'high', label: 'Hard' },
                    ].map((opt) => {
                      const active = form.difficulty === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setForm({ ...form, difficulty: opt.value })}
                          className={`flex-1 rounded-md text-xs transition-colors ${
                            active ? 'bg-brand-soft font-medium text-brand' : 'bg-white text-ink-2 hover:bg-hover'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink">Academic Weight (%)</span>
                  <div className="flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-white px-3 focus-within:border-brand-line focus-within:ring-2 focus-within:ring-brand-soft">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none"
                      value={form.weight_percent}
                      onChange={set('weight_percent')}
                      required
                    />
                    <span className="text-xs text-ink-3">%</span>
                  </div>
                  <span className="text-[11px] text-ink-3">Share of your final subject grade, from 0–100%.</span>
                </label>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink">Initial Status</span>
                  <div className="flex h-10 items-center gap-2 rounded-lg border border-line bg-canvas px-3">
                    <span className="size-1.5 rounded-full bg-ink-3" />
                    <span className="text-[13px] text-ink-2">To Do</span>
                  </div>
                  <span className="text-[11px] text-ink-3">New tasks start in To Do.</span>
                </div>
              </div>

              {error && <p className="rounded-md bg-high-bg px-3 py-2 text-xs text-high">{error}</p>}
            </div>

            <div className="flex h-20 items-center justify-end gap-3 border-t border-line px-6">
              <Button variant="secondary" onClick={onCancel}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Task'}</Button>
            </div>
          </form>
        </Card>

        <Card className="flex w-[384px] shrink-0 flex-col gap-5 p-5">
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-ink">Priority Preview</h2>
            <p className="text-[11px] text-ink-3">Live estimate · as of {todayLabel}</p>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-[32px] leading-none font-semibold text-brand">
                {preview.score}
                <span className="text-[13px] font-normal text-ink-3"> / 100</span>
              </p>
              <span className="text-[11px] text-ink-3">Priority score</span>
            </div>
            <PriorityBadge level={preview.level} />
          </div>

          <div className="rounded-md bg-brand-soft p-3 text-xs leading-[1.6] text-ink-2">
            <span className="font-semibold text-brand">Why {preview.level} priority? </span>
            {preview.reason}
          </div>

          <div className="flex flex-col gap-4">
            {[
              ['Deadline', previewDate, 'A closer deadline increases urgency.'],
              ['Workload', `${form.estimated_hours || 0} hours`, 'More work means an earlier start.'],
              ['Difficulty', DIFF_LABELS[form.difficulty], 'Harder tasks carry more priority weight.'],
              ['Academic weight', `${form.weight_percent || 0}%`, 'Higher grade impact raises priority.'],
            ].map(([label, val, desc]) => (
              <div key={label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">{label}</span>
                  <span className="text-[11px] text-ink-2">{val}</span>
                </div>
                <p className="text-[11px] text-ink-3">{desc}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
}
