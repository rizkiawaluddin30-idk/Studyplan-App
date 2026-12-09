import { db, DEFAULT_SETTINGS, initDatabase } from './db/database';
import { enrich, explain, scoreTask } from './utils/priority';
import { clearNotifiedKey } from './utils/notifications';

function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - diff);
  return d;
}

function validate(body) {
  const errors = [];
  if (!body.title?.trim()) errors.push('Title is required');
  if (!body.subject_id) errors.push('Subject is required');
  if (!body.deadline || Number.isNaN(new Date(body.deadline).getTime())) errors.push('Valid deadline is required');
  if (!(Number(body.estimated_hours) > 0)) errors.push('Estimated hours must be > 0');
  if (!['low', 'medium', 'high'].includes(body.difficulty)) errors.push('Invalid difficulty');
  const w = Number(body.weight_percent);
  if (!(w >= 0 && w <= 100)) errors.push('Weight must be 0-100');
  return errors;
}

async function getSubjectMap() {
  const subjects = await db.subjects.toArray();
  const map = new Map();
  for (const s of subjects) map.set(s.id, s);
  return { subjects: subjects.sort((a, b) => a.name.localeCompare(b.name)), map };
}

function joinSubject(task, subjectMap) {
  const sub = subjectMap.get(Number(task.subject_id));
  return {
    ...task,
    subject_name: sub?.name || 'Unknown Subject',
    subject_code: sub?.code || null,
  };
}

export const api = {
  dashboard: async (params = {}) => {
    const now = new Date();
    const range = params.range || '7';
    const subjectId = params.subject ? Number(params.subject) : null;
    const weekOffset = Number(params.week || 0);

    const settings = (await db.settings.get('app')) || (await initDatabase()) || DEFAULT_SETTINGS;
    const { subjects, map } = await getSubjectMap();
    const rawTasks = await db.tasks.toArray();
    const tasks = rawTasks
      .map((t) => enrich(joinSubject(t, map), now))
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    const active = tasks.filter((t) => t.status !== 'completed');
    const completed = tasks.filter((t) => t.status === 'completed');
    const in48h = active.filter((t) => t.days_left <= 2);

    const weekStart = startOfWeek(now);
    weekStart.setDate(weekStart.getDate() + weekOffset * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const thisWeekStart = startOfWeek(now);
    const completedThisWeek = completed.filter((t) => t.completed_at && new Date(t.completed_at) >= thisWeekStart).length;

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const count = completed.filter((t) => {
        if (!t.completed_at) return false;
        const c = new Date(t.completed_at);
        return c >= d && c < next;
      }).length;
      return {
        label: 'MTWTFSS'[i],
        date: d.toISOString(),
        count,
        isToday: d.getTime() === today.getTime(),
        isFuture: d > today,
      };
    });

    const ranked = [...active].sort((a, b) => b.priority_score - a.priority_score);
    const top = ranked[0] || null;

    let upcoming = ranked.filter((t) => (subjectId ? Number(t.subject_id) === subjectId : true));
    if (range !== 'all') upcoming = upcoming.filter((t) => t.days_left <= Number(range));

    const termWeeks = Number(settings.term_weeks || 16);
    const termStart = new Date(settings.term_start || now);
    const termWeek = Math.min(
      termWeeks,
      Math.max(1, Math.floor((now - termStart) / (7 * 86400000)) + 1),
    );

    return {
      displayName: settings.display_name || '',
      term: { name: settings.term_name || DEFAULT_SETTINGS.term_name, week: termWeek, weeks: termWeeks },
      subjects,
      summary: {
        active: active.length,
        activeSubjects: new Set(active.map((t) => t.subject_id)).size,
        dueSoon: in48h.length,
        completed: completed.length,
        completedThisWeek,
        total: tasks.length,
        completionRate: tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0,
      },
      recommended: top ? { ...top, reason: explain(top, now) } : null,
      upcoming,
      weekly: {
        total: days.reduce((s, d) => s + d.count, 0),
        start: weekStart.toISOString(),
        end: new Date(weekEnd.getTime() - 1).toISOString(),
        days,
      },
      latestCompleted: [...completed]
        .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
        .slice(0, 1),
    };
  },

  tasks: async (q = '') => {
    const { map } = await getSubjectMap();
    const rawTasks = await db.tasks.toArray();
    const query = q.trim().toLowerCase();
    return rawTasks
      .map((t) => enrich(joinSubject(t, map)))
      .filter((t) => (!query ? true : `${t.title} ${t.subject_name}`.toLowerCase().includes(query)))
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  },

  taskDetail: async (id) => {
    const taskId = Number(id);
    const row = await db.tasks.get(taskId);
    if (!row) throw new Error('Task not found');
    const { map } = await getSubjectMap();
    const joined = joinSubject(row, map);
    const checklist = await db.checklist.where('task_id').equals(taskId).sortBy('id');
    const enriched = enrich(joined);
    const { breakdown } = scoreTask(joined);
    return { ...enriched, reason: explain(joined), breakdown, checklist };
  },

  saveNotes: async (id, notes) => {
    await db.tasks.update(Number(id), { notes: notes ?? null });
    return { ok: true };
  },

  addChecklist: async (id, title) => {
    const clean = title?.trim();
    if (!clean) throw new Error('Checklist item title is required');
    const taskId = Number(id);
    const itemId = await db.checklist.add({ task_id: taskId, title: clean, is_done: 0 });
    return { id: itemId, title: clean, is_done: 0 };
  },

  toggleChecklist: async (itemId, is_done) => {
    await db.checklist.update(Number(itemId), { is_done: is_done ? 1 : 0 });
    return { ok: true };
  },

  deleteChecklist: async (itemId) => {
    await db.checklist.delete(Number(itemId));
    return { ok: true };
  },

  subjects: async () => {
    const rows = await db.subjects.toArray();
    return rows.sort((a, b) => a.name.localeCompare(b.name));
  },

  createSubject: async (body) => {
    if (!body.name?.trim()) throw new Error('Subject name is required');
    const id = await db.subjects.add({
      name: body.name.trim(),
      code: body.code?.trim() || null,
      lecturer: body.lecturer?.trim() || null,
      semester: body.semester?.trim() || 'Fall 2026',
      color: body.color || '#5354d9',
    });
    return { id };
  },

  updateSubject: async (id, body) => {
    if (!body.name?.trim()) throw new Error('Subject name is required');
    await db.subjects.update(Number(id), {
      name: body.name.trim(),
      code: body.code?.trim() || null,
      lecturer: body.lecturer?.trim() || null,
      semester: body.semester?.trim() || 'Fall 2026',
      color: body.color || '#5354d9',
    });
    return { ok: true };
  },

  deleteSubject: async (id) => {
    const subjectId = Number(id);
    const tasks = await db.tasks.where('subject_id').equals(subjectId).toArray();
    for (const t of tasks) {
      await db.checklist.where('task_id').equals(t.id).delete();
      clearNotifiedKey(t.id);
    }
    await db.tasks.where('subject_id').equals(subjectId).delete();
    await db.subjects.delete(subjectId);
    return { ok: true };
  },

  settings: async () => {
    return (await db.settings.get('app')) || (await initDatabase()) || { ...DEFAULT_SETTINGS };
  },

  updatePreferences: async (body) => {
    const current = (await db.settings.get('app')) || { ...DEFAULT_SETTINGS };
    await db.settings.put({
      ...current,
      key: 'app',
      display_name: body.display_name !== undefined ? String(body.display_name).trim() : (current.display_name || ''),
      theme: body.theme || current.theme || 'light',
      language: body.language || current.language || 'en',
      date_format: body.date_format || current.date_format || 'MMM D, YYYY',
      time_format: body.time_format || current.time_format || '12h',
      calendar_start_day: body.calendar_start_day || current.calendar_start_day || 'monday',
      default_sort: body.default_sort || current.default_sort || 'priority',
      notif_enabled: body.notif_enabled !== undefined ? Boolean(body.notif_enabled) : current.notif_enabled,
      notif_hours_before: body.notif_hours_before !== undefined ? Number(body.notif_hours_before) : current.notif_hours_before,
    });
    return { ok: true };
  },

  updateDisplayName: async (display_name) => {
    const current = (await db.settings.get('app')) || { ...DEFAULT_SETTINGS };
    await db.settings.put({
      ...current,
      key: 'app',
      display_name: (display_name || '').trim(),
    });
    return { ok: true };
  },

  updateTerm: async (body) => {
    const current = (await db.settings.get('app')) || { ...DEFAULT_SETTINGS };
    await db.settings.put({
      ...current,
      key: 'app',
      term_name: body.term_name?.trim() || current.term_name,
      term_start: body.term_start || current.term_start,
      term_weeks: Number(body.term_weeks || current.term_weeks || 16),
    });
    return { ok: true };
  },

  createTask: async (body) => {
    const errors = validate(body);
    if (errors.length) throw new Error(errors.join(', '));
    const id = await db.tasks.add({
      subject_id: Number(body.subject_id),
      title: body.title.trim(),
      description: body.description || null,
      notes: null,
      deadline: new Date(body.deadline).toISOString(),
      estimated_hours: Number(body.estimated_hours),
      difficulty: body.difficulty,
      weight_percent: Number(body.weight_percent),
      status: 'active',
      completed_at: null,
      created_at: new Date().toISOString(),
    });
    return { id };
  },

  updateTask: async (id, body) => {
    const errors = validate(body);
    if (errors.length) throw new Error(errors.join(', '));
    const taskId = Number(id);
    await db.tasks.update(taskId, {
      subject_id: Number(body.subject_id),
      title: body.title.trim(),
      description: body.description || null,
      deadline: new Date(body.deadline).toISOString(),
      estimated_hours: Number(body.estimated_hours),
      difficulty: body.difficulty,
      weight_percent: Number(body.weight_percent),
    });
    clearNotifiedKey(taskId);
    return { ok: true };
  },

  setStatus: async (id, status) => {
    const allowed = ['active', 'in_progress', 'completed'];
    const nextStatus = allowed.includes(status) ? status : 'active';
    const taskId = Number(id);
    await db.tasks.update(taskId, {
      status: nextStatus,
      completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
    });
    if (nextStatus === 'completed') clearNotifiedKey(taskId);
    return { ok: true };
  },

  deleteTask: async (id) => {
    const taskId = Number(id);
    await db.checklist.where('task_id').equals(taskId).delete();
    await db.tasks.delete(taskId);
    clearNotifiedKey(taskId);
    return { ok: true };
  },
};
