import { useMemo, useState } from 'react';
import { icons } from '../assets/icons';
import { getT } from '../i18n';
import SummaryCard from './SummaryCard';
import { Button, Card, FilterSelect, PriorityBadge } from './ui';
import { dueLabel, isUrgent } from '../utils/format';

const STATUS_STYLE = {
  active: { label: 'To Do', cls: 'bg-[#edf2f8] text-ink-2' },
  in_progress: { label: 'In Progress', cls: 'bg-brand-soft text-brand' },
  completed: { label: 'Completed', cls: 'bg-done-bg text-done' },
};

const PAGE_SIZE = 8;

export default function MyTasksPage({
  tasks,
  subjects,
  summary,
  lang = 'en',
  onAdd,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  const t = getT(lang).pages;
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [status, setStatus] = useState('all'); // 'all' | 'active' | 'in_progress' | 'completed'
  const [priority, setPriority] = useState('all');
  const [sortBy, setSortBy] = useState('priority'); // 'priority' | 'deadline' | 'recent'
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    const todo = tasks.filter((t) => t.status === 'active');
    const inProg = tasks.filter((t) => t.status === 'in_progress');
    const done = tasks.filter((t) => t.status === 'completed');
    const overdue = todo.filter((t) => t.days_left < 0).length;
    return {
      all: tasks.length,
      todo: todo.length,
      overdue,
      inProgress: inProg.length,
      completed: done.length,
    };
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (q && !`${t.title} ${t.subject_name}`.toLowerCase().includes(q)) return false;
      if (subject && String(t.subject_id) !== subject) return false;
      if (status !== 'all' && t.status !== status) return false;
      if (priority !== 'all' && t.priority_level !== priority) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') return (b.priority_score ?? -1) - (a.priority_score ?? -1);
      if (sortBy === 'deadline') return new Date(a.deadline) - new Date(b.deadline);
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [tasks, search, subject, status, priority, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const tabs = [
    { key: 'all', label: t.allTasks, count: counts.all },
    { key: 'active', label: t.toDo, count: counts.todo },
    { key: 'in_progress', label: t.inProgress, count: counts.inProgress },
    { key: 'completed', label: t.completed, count: counts.completed },
  ];

  const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <main className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xl font-semibold text-ink md:text-[26px]">{t.tasksTitle}</p>
          <p className="text-[13px] text-ink-2">{t.tasksSub}</p>
        </div>
        <Button icon={icons.plus} onClick={onAdd}>{t.addTask}</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <SummaryCard
          label={t.allTasks}
          icon={icons.layers}
          value={counts.all}
          hint={`${counts.todo + counts.inProgress} active · ${counts.completed} completed`}
        />
        <SummaryCard
          label={t.toDo}
          icon={icons.clock}
          value={counts.todo}
          hint={counts.overdue ? `${counts.overdue} overdue` : 'on track'}
          hintClass={counts.overdue ? 'text-high' : 'text-ink-3'}
        />
        <SummaryCard
          label={t.inProgress}
          icon={icons.chartPie}
          value={counts.inProgress}
          hint="keep the momentum"
        />
        <SummaryCard
          label={t.completed}
          icon={icons.circleCheckMetric}
          value={counts.completed}
          hint={`${summary?.completedThisWeek ?? 0} this week`}
          hintClass="text-done"
        />
      </div>

      <Card className="flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex h-9 w-full items-center gap-[9px] rounded-lg border border-line bg-canvas px-3 focus-within:border-brand-line focus-within:ring-2 focus-within:ring-brand-soft sm:w-[264px]">
              <img src={icons.search} alt="" className="size-4" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search tasks..."
                className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-ink-3"
              />
            </label>
            <FilterSelect
              value={subject}
              onChange={(v) => { setSubject(v); setPage(1); }}
              options={[{ value: '', label: 'All subjects' }, ...subjects.map((s) => ({ value: String(s.id), label: s.name }))]}
            />
            <FilterSelect
              value={status}
              onChange={(v) => { setStatus(v); setPage(1); }}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'active', label: 'To Do' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
            <FilterSelect
              value={priority}
              onChange={(v) => { setPriority(v); setPage(1); }}
              options={[
                { value: 'all', label: 'All priorities' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-ink-3">Sort by</span>
            <FilterSelect
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: 'priority', label: 'Priority: Highest First' },
                { value: 'deadline', label: 'Deadline: Soonest First' },
                { value: 'recent', label: 'Recently Added' },
              ]}
            />
          </div>
        </div>

        <div className="flex h-12 items-center justify-between gap-4 overflow-x-auto border-t border-line px-4 md:px-5">
          <div className="flex h-full shrink-0 items-center gap-5 md:gap-7">
            {tabs.map((t) => {
              const active = status === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => { setStatus(t.key); setPage(1); }}
                  className={`flex h-full shrink-0 items-center gap-[7px] border-b-2 whitespace-nowrap text-xs transition-colors ${
                    active ? 'border-brand font-semibold text-brand' : 'border-transparent text-ink-2 hover:text-ink'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] ${active ? 'bg-brand-soft text-brand' : 'bg-canvas text-ink-3'}`}>
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="hidden shrink-0 text-[11px] text-ink-3 sm:inline">As of {todayLabel}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="h-11 border-t border-line bg-sidebar text-[11px] font-medium text-ink-2">
                <th className="px-5 font-medium">Task Title</th>
                <th className="px-3 font-medium">Subject</th>
                <th className="px-3 font-medium">Deadline</th>
                <th className="px-3 font-medium">Estimated Duration</th>
                <th className="px-3 font-medium">
                  <span className="inline-flex items-center gap-1">
                    Priority Score
                    <img src={icons.arrowDown} alt="" className="size-3" />
                  </span>
                </th>
                <th className="px-3 font-medium">Status</th>
                <th className="px-5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr className="border-t border-line">
                  <td colSpan={7} className="py-12 text-center text-xs text-ink-3">
                    No tasks match your current filters.
                  </td>
                </tr>
              ) : (
                paged.map((t) => {
                  const done = t.status === 'completed';
                  const st = STATUS_STYLE[t.status] || STATUS_STYLE.active;
                  const dateText = new Date(t.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                  return (
                    <tr key={t.id} className="h-[66px] border-t border-line bg-white transition-colors hover:bg-hover">
                      <td className="max-w-[260px] px-5">
                        <button type="button" onClick={() => onView(t)} className={`truncate text-left text-[13px] font-medium hover:text-brand ${done ? 'text-ink-2 line-through' : 'text-ink'}`}>
                          {t.title}
                        </button>
                      </td>
                      <td className="max-w-[180px] px-3 text-xs text-ink-2">{t.subject_name}</td>
                      <td className="px-3 whitespace-nowrap">
                        <p className="text-xs text-ink">{dateText}</p>
                        <p className={`mt-0.5 text-[10px] ${!done && isUrgent(t) ? 'text-high' : 'text-ink-3'}`}>
                          {done ? 'Completed' : dueLabel(t).replace(/^Due /, '')}
                        </p>
                      </td>
                      <td className="px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
                          <img src={icons.clockSmall} alt="" className="size-[13px]" />
                          {t.estimated_hours}h
                        </span>
                      </td>
                      <td className="px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          {t.priority_score != null ? (
                            <p className="text-[13px] font-semibold text-brand">
                              {t.priority_score}
                              <span className="text-[10px] font-normal text-ink-3"> / 100</span>
                            </p>
                          ) : (
                            <span className="text-xs text-ink-3">–</span>
                          )}
                          <PriorityBadge level={t.priority_level} />
                        </div>
                      </td>
                      <td className="px-3">
                        <select
                          value={t.status}
                          onChange={(e) => onStatusChange(t, e.target.value)}
                          aria-label={`Status for ${t.title}`}
                          className={`cursor-pointer rounded-md px-2 py-1 text-[11px] outline-none ${st.cls}`}
                        >
                          <option value="active">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      </td>
                      <td className="px-5 whitespace-nowrap">
                        <div className="flex items-center gap-3 text-[11px]">
                          <button type="button" onClick={() => onView(t)} className="text-brand hover:underline">View</button>
                          <button type="button" onClick={() => onEdit(t)} className="text-ink-2 hover:underline">Edit</button>
                          <button type="button" onClick={() => onDelete(t)} className="text-high hover:underline">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-ink-3">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} tasks
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="flex size-7 items-center justify-center rounded-md border border-line bg-white hover:bg-hover disabled:opacity-40"
              >
                <img src={icons.chevronLeft} alt="Previous" className="size-3.5" />
              </button>
              <span className="px-2 text-ink-2">Page {safePage} of {totalPages}</span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="flex size-7 items-center justify-center rounded-md border border-line bg-white hover:bg-hover disabled:opacity-40"
              >
                <img src={icons.chevronRight} alt="Next" className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </main>
  );
}
