// Priority recommendation engine.
// Score (0-100) = urgency (40) + workload (20) + difficulty (20) + importance (20)

const DIFFICULTY_POINTS = { low: 7, medium: 13, high: 20 };
const DAY = 24 * 60 * 60 * 1000;

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export function daysUntil(deadline, now = new Date()) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(deadline);
  const startOfDeadline = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((startOfDeadline - startOfToday) / DAY);
}

export function scoreTask(task, now = new Date()) {
  const hoursLeft = (new Date(task.deadline) - now) / (60 * 60 * 1000);
  const days = Math.max(hoursLeft / 24, 0);
  const hours = Number(task.estimated_hours);

  const urgency = 40 * clamp(1 - days / 14);
  const workload = 20 * clamp(hours / 6);
  const difficulty = DIFFICULTY_POINTS[task.difficulty] ?? 13;
  const importance = 20 * clamp(Number(task.weight_percent) / 25);

  const score = Math.round(urgency + workload + difficulty + importance);
  const level = score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low';
  return {
    score: Math.min(score, 100),
    level,
    breakdown: {
      urgency: Math.round(urgency),
      workload: Math.round(workload),
      difficulty: Math.round(difficulty),
      importance: Math.round(importance),
    },
  };
}

export function explain(task, now = new Date()) {
  const d = daysUntil(task.deadline, now);
  const hours = Number(task.estimated_hours);
  const due =
    d < 0 ? 'Overdue' : d === 0 ? 'Due today' : `Due in ${d} day${d === 1 ? '' : 's'}`;
  const parts = [`${due} with ${hours} hour${hours === 1 ? '' : 's'} of work remaining.`];
  const extras = [];
  if (task.difficulty === 'high') extras.push('high difficulty');
  if (Number(task.weight_percent) >= 15) extras.push(`${task.weight_percent}% course weight`);
  if (extras.length) {
    parts.push(`Its ${extras.join(' and ')} make${extras.length > 1 ? '' : 's'} it the most important task to start now.`);
  } else {
    parts.push('It has the nearest deadline relative to its workload, so starting now keeps you on track.');
  }
  return parts.join(' ');
}

export function enrich(task, now = new Date()) {
  const { score, level } = scoreTask(task, now);
  return {
    ...task,
    estimated_hours: Number(task.estimated_hours),
    days_left: daysUntil(task.deadline, now),
    priority_score: task.status === 'completed' ? null : score,
    priority_level: task.status === 'completed' ? 'completed' : level,
  };
}
