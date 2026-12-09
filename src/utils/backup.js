import { db, DEFAULT_SETTINGS } from '../db/database';

export async function exportBackupJson() {
  const [subjects, tasks, checklist, settings] = await Promise.all([
    db.subjects.toArray(),
    db.tasks.toArray(),
    db.checklist.toArray(),
    db.settings.get('app'),
  ]);

  const payload = {
    version: 1,
    exported_at: new Date().toISOString(),
    subjects,
    tasks,
    checklist,
    settings: settings || DEFAULT_SETTINGS,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studyplan-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function importBackupJson(fileText) {
  const data = JSON.parse(fileText);
  if (!data || !Array.isArray(data.subjects) || !Array.isArray(data.tasks)) {
    throw new Error('Invalid backup file format.');
  }

  await db.transaction('rw', db.subjects, db.tasks, db.checklist, db.settings, async () => {
    await db.subjects.clear();
    await db.tasks.clear();
    await db.checklist.clear();

    if (data.subjects.length) await db.subjects.bulkAdd(data.subjects);
    if (data.tasks.length) await db.tasks.bulkAdd(data.tasks);
    if (Array.isArray(data.checklist) && data.checklist.length) {
      await db.checklist.bulkAdd(data.checklist);
    }
    if (data.settings && typeof data.settings === 'object') {
      await db.settings.put({ ...DEFAULT_SETTINGS, ...data.settings, key: 'app' });
    }
  });
}

export async function resetAllData() {
  await db.transaction('rw', db.subjects, db.tasks, db.checklist, db.settings, async () => {
    await db.subjects.clear();
    await db.tasks.clear();
    await db.checklist.clear();
    await db.settings.put({ ...DEFAULT_SETTINGS });
  });
  localStorage.removeItem('studyplan_notified_keys');
}
