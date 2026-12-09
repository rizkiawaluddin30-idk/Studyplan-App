export function relativeDeadline(daysLeft) {
  if (daysLeft < 0) return 'Overdue';
  if (daysLeft === 0) return 'Today';
  if (daysLeft === 1) return 'Tomorrow';
  return `In ${daysLeft} days`;
}

export function dueLabel(task) {
  const time = new Date(task.deadline).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const d = task.days_left;
  if (d < 0) return `Overdue · ${time}`;
  if (d === 0) return `Due today, ${time}`;
  if (d === 1) return `Due tomorrow, ${time}`;
  return `Due in ${d} days, ${time}`;
}

export const isUrgent = (task) => task.days_left <= 2;

export function shortRange(startIso, endIso) {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const m = (d) => d.toLocaleDateString('en-US', { month: 'short' });
  return s.getMonth() === e.getMonth()
    ? `${m(s)} ${s.getDate()} – ${e.getDate()}`
    : `${m(s)} ${s.getDate()} – ${m(e)} ${e.getDate()}`;
}

export function completedWhen(iso) {
  const d = new Date(iso);
  const today = new Date();
  const diff = Math.round(
    (new Date(today.getFullYear(), today.getMonth(), today.getDate()) -
      new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000,
  );
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return `${diff} days ago`;
}

export const toLocalInput = (iso) => {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
