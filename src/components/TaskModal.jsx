import { useEffect, useState } from 'react';
import { Button, PriorityBadge } from './ui';
import { toLocalInput, dueLabel } from '../utils/format';

const empty = (subjects) => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(23, 59, 0, 0);
  return {
    title: '',
    subject_id: subjects[0]?.id ?? '',
    description: '',
    deadline: toLocalInput(d),
    estimated_hours: 2,
    difficulty: 'medium',
    weight_percent: 10,
  };
};

const field = 'h-9 w-full rounded-lg border border-line bg-white px-3 text-[13px] text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft';
const Label = ({ children }) => <span className="mb-1.5 block text-xs font-medium text-ink-2">{children}</span>;

/**
 * mode: 'create' | 'view' | 'edit'
 */
export default function TaskModal({ open, mode: initialMode, task, subjects, onClose, onSave, onDelete, onToggle }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState(empty(subjects));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError('');
    setForm(task ? { ...task, deadline: toLocalInput(task.deadline), description: task.description || '' } : empty(subjects));
  }, [open, initialMode, task, subjects]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        subject_id: Number(form.subject_id),
        estimated_hours: Number(form.estimated_hours),
        weight_percent: Number(form.weight_percent),
        deadline: new Date(form.deadline).toISOString(),
      }, task?.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-[520px] rounded-xl border border-line bg-white shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-base font-semibold text-ink">
            {mode === 'create' ? 'Add task' : mode === 'edit' ? 'Edit task' : 'Task details'}
          </h2>
          <button type="button" onClick={onClose} className="rounded-md px-2 text-lg text-ink-3 hover:bg-hover" aria-label="Close">×</button>
        </div>

        {mode === 'view' && task ? (
          <div className="flex flex-col gap-4 px-6 py-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-lg font-semibold ${task.status === 'completed' ? 'text-ink-2 line-through' : 'text-ink'}`}>{task.title}</p>
                <p className="mt-1 text-xs text-ink-2">{task.subject_name} · {dueLabel(task)}</p>
              </div>
              <PriorityBadge level={task.priority_level} />
            </div>
            {task.description && <p className="text-[13px] leading-relaxed text-ink-2">{task.description}</p>}
            <dl className="grid grid-cols-4 gap-3 rounded-lg bg-canvas p-3 text-center">
              {[
                ['Score', task.priority_score ?? '–'],
                ['Estimate', `${task.estimated_hours}h`],
                ['Difficulty', task.difficulty],
                ['Weight', `${task.weight_percent}%`],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[10px] text-ink-3 uppercase">{k}</dt>
                  <dd className="mt-1 text-[13px] font-medium text-ink capitalize">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex justify-between pt-1">
              <Button variant="danger" size="sm" onClick={() => onDelete(task)}>Delete</Button>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setMode('edit')}>Edit</Button>
                <Button size="sm" onClick={() => onToggle(task)}>
                  {task.status === 'completed' ? 'Mark as active' : 'Mark as completed'}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4 px-6 py-5">
            <label>
              <Label>Title</Label>
              <input className={field} value={form.title} onChange={set('title')} placeholder="e.g. Database Design Report" autoFocus required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                <Label>Subject</Label>
                <select className={field} value={form.subject_id} onChange={set('subject_id')} required>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label>
                <Label>Deadline</Label>
                <input type="datetime-local" className={field} value={form.deadline} onChange={set('deadline')} required />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label>
                <Label>Estimated hours</Label>
                <input type="number" min="0.5" step="0.5" className={field} value={form.estimated_hours} onChange={set('estimated_hours')} required />
              </label>
              <label>
                <Label>Difficulty</Label>
                <select className={field} value={form.difficulty} onChange={set('difficulty')}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label>
                <Label>Grade weight (%)</Label>
                <input type="number" min="0" max="100" className={field} value={form.weight_percent} onChange={set('weight_percent')} required />
              </label>
            </div>
            <label>
              <Label>Notes (optional)</Label>
              <textarea rows={3} className={`${field} h-auto py-2`} value={form.description} onChange={set('description')} />
            </label>
            {error && <p className="rounded-md bg-high-bg px-3 py-2 text-xs text-high">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => (mode === 'edit' ? setMode('view') : onClose())}>Cancel</Button>
              <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Add task'}</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
