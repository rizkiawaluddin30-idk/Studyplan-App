import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { initDatabase } from './db/database';
import { syncTaskReminders } from './utils/notifications';
import { icons } from './assets/icons';
import { getT } from './i18n';
import SplashScreen from './components/SplashScreen';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import SummaryCard from './components/SummaryCard';
import RecommendedTask from './components/RecommendedTask';
import UpcomingDeadlines from './components/UpcomingDeadlines';
import WeeklyProductivity from './components/WeeklyProductivity';
import TaskProgress from './components/TaskProgress';
import TaskModal from './components/TaskModal';
import MyTasksPage from './components/MyTasksPage';
import AddTaskPage from './components/AddTaskPage';
import CalendarPage from './components/CalendarPage';
import MySubjectsPage from './components/MySubjectsPage';
import TaskDetailPage from './components/TaskDetailPage';
import StatisticsPage from './components/StatisticsPage';
import SettingsPage from './components/SettingsPage';
import { Button } from './components/ui';

const TITLES = {
  dashboard: 'Dashboard', tasks: 'My Tasks', 'add-task': 'Add New Task', 'task-detail': 'Task Detail',
  calendar: 'Calendar', subjects: 'My Subjects', statistics: 'Statistics', settings: 'Settings',
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [page, setPage] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('studyplan_theme') || 'light');
  const [lang, setLang] = useState(() => localStorage.getItem('studyplan_lang') || 'en');
  const [data, setData] = useState(null);
  const [allTasks, setAllTasks] = useState([]);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ subject: '', range: '7' });
  const [week, setWeek] = useState('0');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, mode: 'create', task: null });

  const load = useCallback(async () => {
    try {
      const [d, t, s] = await Promise.all([
        api.dashboard({ subject: filters.subject, range: filters.range, week }),
        api.tasks(),
        api.settings(),
      ]);
      setData(d);
      setAllTasks(t);
      setError('');
      syncTaskReminders(t, s).catch(() => {});
      return d;
    } catch (e) {
      setError(e.message);
    }
  }, [filters, week]);

  useEffect(() => {
    let active = true;
    (async () => {
      const minDelay = new Promise((r) => setTimeout(r, 600));
      try {
        const s = await initDatabase();
        if (s?.theme) setTheme(s.theme);
        if (s?.language) setLang(s.language);
        await Promise.all([load(), minDelay]);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => { active = false; };
  }, [load]);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const [t, s] = await Promise.all([api.tasks(), api.settings()]);
        await syncTaskReminders(t, s);
      } catch {
        // ignore background reminder errors
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    localStorage.setItem('studyplan_theme', theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const updateLang = (next) => {
    setLang(next);
    localStorage.setItem('studyplan_lang', next);
  };

  const upcoming = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return q ? data.upcoming.filter((t) => `${t.title} ${t.subject_name}`.toLowerCase().includes(q)) : data.upcoming;
  }, [data, search]);

  const refreshModalTask = (d, id) => {
    if (!d || !id) return;
    const all = [...d.upcoming, ...d.latestCompleted, d.recommended].filter(Boolean);
    const t = all.find((x) => x.id === id);
    setModal((m) => (t ? { ...m, task: t, mode: 'view' } : { ...m, open: false }));
  };

  const setStatus = async (task, nextStatus) => {
    await api.setStatus(task.id, nextStatus);
    const d = await load();
    if (modal.open) {
      if (nextStatus !== 'completed') refreshModalTask(d, task.id);
      else setModal((m) => ({ ...m, open: false }));
    }
  };

  const toggle = (task) => setStatus(task, task.status === 'completed' ? 'active' : 'completed');

  const save = async (body, id) => {
    if (id) await api.updateTask(id, body);
    else await api.createTask(body);
    const d = await load();
    if (id) refreshModalTask(d, id);
    else setModal((m) => ({ ...m, open: false }));
  };

  const remove = async (task) => {
    if (!confirm(`Delete "${task.title}"?`)) return;
    await api.deleteTask(task.id);
    setModal((m) => ({ ...m, open: false }));
    load();
  };

  const openTask = (task) => {
    setSelectedTaskId(task.id);
    setPage('task-detail');
  };

  if (booting) {
    return <SplashScreen />;
  }

  const s = data?.summary;
  const t = getT(lang);
  const pageTitle = t.titles[page] || TITLES[page];
  const today = new Date().toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const notifications = data ? data.upcoming.filter((item) => item.days_left <= 2).map((item) => ({ id: item.id, title: item.title, text: item.days_left <= 0 ? 'Due today' : item.days_left === 1 ? 'Due tomorrow' : 'Due in 2 days' })) : [];

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar
        page={page === 'add-task' || page === 'task-detail' ? 'tasks' : page}
        lang={lang}
        open={mobileMenu}
        onClose={() => setMobileMenu(false)}
        onNavigate={setPage}
        counts={{ active: s?.active ?? 0, subjects: data?.subjects.length ?? 0 }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={pageTitle}
          lang={lang}
          search={search}
          onSearch={(v) => { setSearch(v); setPage('dashboard'); }}
          onNavigate={setPage}
          onMenuClick={() => setMobileMenu(true)}
          notifications={notifications}
        />

        {error && (
          <div className="m-8 rounded-xl border border-high/20 bg-high-bg p-4 text-sm text-high">
            <b>Could not load local data:</b> {error}
          </div>
        )}

        {page === 'task-detail' && selectedTaskId && data ? (
          <TaskDetailPage
            taskId={selectedTaskId}
            onBack={() => setPage('tasks')}
            onEdit={(task) => setModal({ open: true, mode: 'edit', task })}
            onStatusChange={setStatus}
            onDelete={async (task) => {
              await api.deleteTask(task.id);
              await load();
              setPage('tasks');
            }}
          />
        ) : page === 'add-task' && data ? (
          <AddTaskPage
            subjects={data.subjects}
            onCancel={() => setPage('tasks')}
            onSave={async (body) => {
              await api.createTask(body);
              await load();
              setPage('tasks');
            }}
          />
        ) : page === 'tasks' && data ? (
          <MyTasksPage
            tasks={allTasks}
            subjects={data.subjects}
            summary={s}
            lang={lang}
            onAdd={() => setPage('add-task')}
            onView={openTask}
            onEdit={(task) => setModal({ open: true, mode: 'edit', task })}
            onDelete={remove}
            onStatusChange={setStatus}
          />
        ) : page === 'calendar' && data ? (
          <CalendarPage
            tasks={allTasks}
            upcoming={data.upcoming}
            lang={lang}
            onAdd={() => setPage('add-task')}
            onOpenTask={openTask}
          />
        ) : page === 'subjects' && data ? (
          <MySubjectsPage
            subjects={data.subjects}
            tasks={allTasks}
            lang={lang}
            onSave={async (body, id) => {
              if (id) await api.updateSubject(id, body);
              else await api.createSubject(body);
              await load();
            }}
            onDelete={async (sub) => {
              if (!confirm(`Delete "${sub.name}" and its tasks?`)) return;
              await api.deleteSubject(sub.id);
              load();
            }}
          />
        ) : page === 'statistics' && data ? (
          <StatisticsPage tasks={allTasks} subjects={data.subjects} lang={lang} />
        ) : page === 'settings' && data ? (
          <SettingsPage lang={lang} onThemeChange={setTheme} onLangChange={updateLang} onDataChanged={load} />
        ) : page !== 'dashboard' ? (
          <div className="m-8 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-white p-10 text-center">
            <p className="text-base font-semibold text-ink">{TITLES[page]}</p>
            <p className="mt-1 text-xs text-ink-3">This page will be built in the next iteration.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setPage('dashboard')}>Back to dashboard</Button>
          </div>
        ) : data && (
          <main className="flex flex-col gap-6 p-4 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="text-xl font-semibold text-ink md:text-[26px]">{t.dashboard.greeting}{data.displayName ? `, ${data.displayName}` : ''}.</p>
                <p className="text-xs text-ink-2 md:text-[13px]">
                  {today} · {t.dashboard.dueLine(data.summary.dueSoon)}
                </p>
              </div>
              <Button icon={icons.plus} onClick={() => setPage('add-task')}>{t.dashboard.addTask}</Button>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SummaryCard label={t.dashboard.activeTasks} icon={icons.layers} value={data.summary.active} hint={t.dashboard.acrossSubjects(data.summary.activeSubjects)} />
              <SummaryCard label={t.dashboard.dueSoon} icon={icons.clock} value={data.summary.dueSoon} hint={t.dashboard.within2Days} />
              <SummaryCard label={t.dashboard.completedTasks} icon={icons.circleCheckMetric} value={data.summary.completed} hint={t.dashboard.thisWeekHint(data.summary.completedThisWeek)} hintClass="text-done" />
              <SummaryCard label={t.dashboard.completionRate} icon={icons.chartPie} value={`${data.summary.completionRate}%`} hint={t.dashboard.ofTasks(data.summary.completed, data.summary.total)} />
            </div>

            <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start">
              <div className="flex min-w-0 flex-[744] flex-col gap-5">
                <RecommendedTask task={data.recommended} lang={lang} onView={openTask} />
                <UpcomingDeadlines
                  tasks={upcoming}
                  subjects={data.subjects}
                  lang={lang}
                  filters={filters}
                  onFilter={setFilters}
                  onToggle={toggle}
                  onOpen={openTask}
                  search={search}
                />
              </div>
              <div className="flex min-w-0 flex-[384] flex-col gap-5 lg:min-w-[340px]">
                <WeeklyProductivity weekly={data.weekly} week={week} lang={lang} onWeek={setWeek} />
                <TaskProgress summary={data.summary} latest={data.latestCompleted} lang={lang} onOpen={openTask} />
              </div>
            </div>
          </main>
        )}
      </div>

      <TaskModal
        open={modal.open}
        mode={modal.mode}
        task={modal.task}
        subjects={data?.subjects ?? []}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onSave={save}
        onDelete={remove}
        onToggle={toggle}
      />
    </div>
  );
}
