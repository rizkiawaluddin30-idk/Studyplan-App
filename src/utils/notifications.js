const NOTIFIED_STORAGE_KEY = 'studyplan_notified_keys';

export function isTauriRuntime() {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function getNotifiedMap() {
  try {
    return JSON.parse(localStorage.getItem(NOTIFIED_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveNotifiedMap(map) {
  localStorage.setItem(NOTIFIED_STORAGE_KEY, JSON.stringify(map));
}

export function clearNotifiedKey(taskId) {
  const map = getNotifiedMap();
  const prefix = `${taskId}:`;
  let changed = false;
  for (const k of Object.keys(map)) {
    if (k.startsWith(prefix)) {
      delete map[k];
      changed = true;
    }
  }
  if (changed) saveNotifiedMap(map);
}

export async function ensureNotificationPermission() {
  if (isTauriRuntime()) {
    const notif = await import('@tauri-apps/plugin-notification');
    let granted = await notif.isPermissionGranted();
    if (!granted) {
      const permission = await notif.requestPermission();
      granted = permission === 'granted';
    }
    return granted;
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
  }
  return false;
}

export async function sendLocalNotification({ title, body }) {
  const granted = await ensureNotificationPermission();
  if (!granted) return false;

  if (isTauriRuntime()) {
    const { sendNotification } = await import('@tauri-apps/plugin-notification');
    sendNotification({ title, body });
    return true;
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    new Notification(title, { body });
    return true;
  }
  return false;
}

export async function sendTestNotification(lang = 'en') {
  const isId = lang === 'id';
  return sendLocalNotification({
    title: 'Studyplan',
    body: isId
      ? 'Notifikasi lokal aktif! Pengingat tenggat tugas akan muncul di sini.'
      : 'Local notifications are active! Assignment deadline reminders will appear here.',
  });
}

export async function syncTaskReminders(tasks = [], settings = {}) {
  if (!settings?.notif_enabled) return;
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  const hoursBefore = Number(settings.notif_hours_before || 24);
  const now = Date.now();
  const windowMs = hoursBefore * 60 * 60 * 1000;
  const notified = getNotifiedMap();
  let changed = false;

  for (const task of tasks) {
    if (task.status === 'completed' || !task.deadline) continue;
    const dueMs = new Date(task.deadline).getTime();
    if (Number.isNaN(dueMs)) continue;

    const diffMs = dueMs - now;
    if (diffMs > 0 && diffMs <= windowMs) {
      const key = `${task.id}:${task.deadline}:${hoursBefore}`;
      if (!notified[key]) {
        const hoursLeft = Math.max(1, Math.round(diffMs / (60 * 60 * 1000)));
        const isId = settings.language === 'id';
        await sendLocalNotification({
          title: isId ? `Pengingat: ${task.title}` : `Reminder: ${task.title}`,
          body: isId
            ? `${task.subject_name || 'Tugas'} jatuh tempo dalam ~${hoursLeft} jam.`
            : `${task.subject_name || 'Task'} is due in ~${hoursLeft} hour(s).`,
        });
        notified[key] = new Date().toISOString();
        changed = true;
      }
    }
  }

  if (changed) saveNotifiedMap(notified);
}
