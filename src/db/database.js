import Dexie from 'dexie';

export const db = new Dexie('studyplan_local_db');

db.version(1).stores({
  subjects: '++id, name, code, semester',
  tasks: '++id, subject_id, deadline, status, created_at',
  checklist: '++id, task_id',
  settings: 'key',
});

export const DEFAULT_SETTINGS = {
  key: 'app',
  display_name: '',
  term_name: 'Semester Gasal 2026',
  term_start: new Date().toISOString().slice(0, 10),
  term_weeks: 16,
  theme: 'light',
  language: 'en',
  date_format: 'MMM D, YYYY',
  time_format: '12h',
  calendar_start_day: 'monday',
  default_sort: 'priority',
  notif_enabled: true,
  notif_hours_before: 24,
};

export async function initDatabase() {
  await db.open();
  const existing = await db.settings.get('app');
  if (!existing) {
    await db.settings.put({ ...DEFAULT_SETTINGS });
  }
  return db.settings.get('app');
}
