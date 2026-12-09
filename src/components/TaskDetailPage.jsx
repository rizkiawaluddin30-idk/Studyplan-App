import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { icons } from '../assets/icons';
import { Button, Card, PriorityBadge, ProgressIndicator } from './ui';
import { dueLabel, isUrgent } from '../utils/format';

const STATUS_BADGE = {
  active: { label: 'To Do', cls: 'bg-[#edf2f8] text-ink-2' },
  in_progress: { label: 'In Progress', cls: 'bg-brand-soft text-brand' },
  completed: { label: 'Completed', cls: 'bg-done-bg text-done' },
  overdue: { label: 'Overdue', cls: 'bg-high-bg text-high' },
};

const DIFF_LABEL = { low: 'Easy', medium: 'Medium', high: 'Hard' };

export default function TaskDetailPage({ taskId, onBack, onEdit, onStatusChange, onDelete }) {
  const [task, setTask] = useState(null);
  const [notes, setNotes] = useState('');
  const [savedNotes, setSavedNotes] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // 'complete' | 'delete' | null

  const load = useCallback(async () => {
    const d = await api.taskDetail(taskId);
    setTask(d);
    setNotes(d.notes || '');
  }, [taskId]);

  useEffect(() => { load(); }, [load]);

  if (!task) {
    return (
      <main className="p-8">
        <Card className="p-8 text-center text-xs text-ink-3">Loading task details…</Card>
      </main>
    );
  }

  const isOverdue = task.status !== 'completed' && task.days_left < 0;
  const statusKey = isOverdue ? 'overdue' : task.status;
  const st = STATUS_BADGE[statusKey] || STATUS_BADGE.active;

  const doneCount = task.checklist.filter((c) => c.is_done).length;
  const progress = task.status === 'completed'
    ? 100
    : task.checklist.length
      ? Math.round((doneCount / task.checklist.length) * 100)
      : task.status === 'in_progress' ? 45 : 0;

  const handleSaveNotes = async () => {
    await api.saveNotes(task.id, notes);
    setSavedNotes(true);
    setTimeout(() => setSavedNotes(false), 2000);
  };

  const handleAddChecklist = async (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    await api.addChecklist(task.id, newItem.trim());
    setNewItem('');
    load();
  };

  const handleToggleChecklist = async (item) => {
    await api.toggleChecklist(item.id, !item.is_done);
    load();
  };

  const handleDeleteChecklist = async (item) => {
    await api.deleteChecklist(item.id);
    load();
  };

  const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const fmtDateTime = (iso) =>
    `${fmtDate(iso)} · ${new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

  const factors = [
    { label: 'Deadline urgency', val: task.breakdown?.urgency ?? 0, max: 40 },
    { label: 'Estimated workload', val: task.breakdown?.workload ?? 0, max: 20 },
    { label: 'Difficulty level', val: task.breakdown?.difficulty ?? 0, max: 20 },
    { label: 'Academic importance', val: task.breakdown?.importance ?? 0, max: 20 },
  ];

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs text-ink-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline">
            <img src={icons.chevronLeft} alt="" className="size-3.5" />
            Back to My Tasks
          </button>
          <span>/</span>
          <span>My Tasks / Task Detail</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3">
              <h1 className={`text-[26px] font-semibold ${task.status === 'completed' ? 'text-ink-2 line-through' : 'text-ink'}`}>
                {task.title}
              </h1>
              <span className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${st.cls}`}>{st.label}</span>
            </div>
            <p className="text-[13px] text-ink-2">
              {task.subject_name}{task.subject_code ? ` (${task.subject_code})` : ''}
            </p>
          </div>

          <div className="relative flex items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => onEdit(task)}>Edit Task</Button>
            <Button variant="secondary" size="sm" onClick={() => setMoreOpen((v) => !v)}>More Actions ▾</Button>
            {moreOpen && (
              <div className="absolute right-0 top-10 z-20 w-48 rounded-xl border border-line bg-white p-1.5 shadow-lg">
                {task.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => { setMoreOpen(false); setConfirmAction('complete'); }}
                    className="block w-full rounded-md px-3 py-2 text-left text-xs text-done hover:bg-done-bg"
                  >
                    Mark as Completed
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); setConfirmAction('delete'); }}
                  className="block w-full rounded-md px-3 py-2 text-left text-xs text-high hover:bg-high-bg"
                >
                  Delete Task
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-sm font-semibold text-ink">Task Overview</h2>
            <p className="text-[13px] leading-relaxed text-ink-2">
              {task.description || 'No description provided for this assignment.'}
            </p>
            <div className="flex gap-6 border-t border-line pt-3 text-[11px] text-ink-3">
              <span>Created: <strong className="font-medium text-ink-2">{fmtDate(task.created_at)}</strong></span>
              <span>Last updated: <strong className="font-medium text-ink-2">{fmtDate(task.updated_at || task.created_at)}</strong></span>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-sm font-semibold text-ink">Task Information</h2>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                ['Subject', `${task.subject_name}${task.subject_code ? ` (${task.subject_code})` : ''}`],
                ['Deadline', fmtDateTime(task.deadline)],
                ['Estimated Duration', `${task.estimated_hours} hours`],
                ['Difficulty Level', DIFF_LABEL[task.difficulty] || task.difficulty],
                ['Academic Weight', `${task.weight_percent}% of grade`],
                ['Current Status', st.label],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-canvas p-3">
                  <dt className="text-[10px] font-medium text-ink-3 uppercase">{k}</dt>
                  <dd className="mt-1 text-xs font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Progress Tracking</h2>
              <span className="text-sm font-semibold text-brand">{progress}%</span>
            </div>
            <ProgressIndicator value={progress} />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-ink-2">Update status:</span>
                <select
                  value={task.status}
                  onChange={async (e) => {
                    await onStatusChange(task, e.target.value);
                    load();
                  }}
                  className="h-8 rounded-md border border-line bg-white px-2.5 text-xs text-ink outline-none"
                >
                  <option value="active">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              {task.status !== 'completed' && (
                <Button size="sm" onClick={() => setConfirmAction('complete')}>Mark as Completed</Button>
              )}
            </div>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Task Checklist</h2>
              <span className="text-[11px] text-ink-3">{doneCount} of {task.checklist.length} done</span>
            </div>
            <div className="flex flex-col gap-2">
              {task.checklist.length === 0 && (
                <p className="text-xs text-ink-3">Break this assignment into smaller subtasks below.</p>
              )}
              {task.checklist.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={Boolean(item.is_done)}
                      onChange={() => handleToggleChecklist(item)}
                      className="size-4 accent-brand"
                    />
                    <span className={`text-[13px] ${item.is_done ? 'text-ink-3 line-through' : 'text-ink'}`}>
                      {item.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDeleteChecklist(item)}
                    className="text-xs text-ink-3 hover:text-high"
                    aria-label={`Remove ${item.title}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddChecklist} className="flex gap-2 pt-1">
              <input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                placeholder="Add a subtask..."
                className="h-9 flex-1 rounded-lg border border-line-strong bg-white px-3 text-xs text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft"
              />
              <Button type="submit" variant="secondary" size="sm">Add</Button>
            </form>
          </Card>

          <Card className="flex flex-col gap-3 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Personal Notes</h2>
              {savedNotes && <span className="text-[11px] font-medium text-done">Saved</span>}
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write personal reminders, references, or study notes..."
              className="w-full rounded-lg border border-line-strong bg-white p-3 text-[13px] text-ink outline-none focus:border-brand-line focus:ring-2 focus:ring-brand-soft"
            />
            <div className="flex justify-end">
              <Button size="sm" variant="secondary" onClick={handleSaveNotes}>Save Notes</Button>
            </div>
          </Card>
        </div>

        <div className="flex w-[360px] shrink-0 flex-col gap-5">
          <Card className="flex flex-col gap-5 border-brand-line p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Priority Analysis</h2>
              <PriorityBadge level={task.priority_level} />
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[32px] leading-none font-semibold text-brand">
                {task.priority_score ?? 100}
                <span className="text-[13px] font-normal text-ink-3"> / 100</span>
              </p>
              <ProgressIndicator value={task.priority_score ?? 100} />
            </div>

            <div className="rounded-md bg-brand-soft p-3 text-xs leading-[1.6] text-ink-2">
              <span className="font-semibold text-brand">Recommendation: </span>
              {task.reason}
            </div>

            <div className="flex flex-col gap-3.5">
              {factors.map((f) => (
                <div key={f.label} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink-2">{f.label}</span>
                    <span className="font-medium text-ink">{f.val} / {f.max}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
                    <div className="h-1.5 rounded-full bg-brand" style={{ width: `${Math.round((f.val / f.max) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-2 p-5">
            <h2 className="text-sm font-semibold text-ink">Upcoming Deadline</h2>
            <p className={`text-sm font-semibold ${task.status !== 'completed' && isUrgent(task) ? 'text-high' : 'text-ink'}`}>
              {task.status === 'completed' ? 'Completed' : dueLabel(task)}
            </p>
            <p className="text-xs text-ink-3">{fmtDateTime(task.deadline)}</p>
          </Card>
        </div>
      </div>

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4" onMouseDown={() => setConfirmAction(null)}>
          <div className="w-full max-w-[400px] rounded-xl border border-line bg-white p-6 shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-ink">
              {confirmAction === 'delete' ? 'Delete Task?' : 'Mark Task as Completed?'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-2">
              {confirmAction === 'delete'
                ? `Are you sure you want to delete "${task.title}"? This action cannot be undone.`
                : `Mark "${task.title}" as completed? This will update your completion rate and weekly progress.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmAction(null)}>Cancel</Button>
              {confirmAction === 'delete' ? (
                <Button variant="danger" size="sm" onClick={() => onDelete(task)}>Delete</Button>
              ) : (
                <Button
                  size="sm"
                  onClick={async () => {
                    await onStatusChange(task, 'completed');
                    setConfirmAction(null);
                    load();
                  }}
                >
                  Confirm
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
