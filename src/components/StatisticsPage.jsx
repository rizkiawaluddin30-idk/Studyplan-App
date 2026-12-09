import { useMemo, useState } from 'react';
import { icons } from '../assets/icons';
import { getT } from '../i18n';
import SummaryCard from './SummaryCard';
import { Card, FilterSelect } from './ui';

const RANGE_OPTIONS = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'semester', label: 'This Semester' },
];

export default function StatisticsPage({ tasks, subjects, lang = 'en' }) {
  const t = getT(lang).pages;
  const [range, setRange] = useState('semester');

  const scopedTasks = useMemo(() => {
    if (range === 'semester') return tasks;
    const now = new Date();
    const days = range === 'week' ? 7 : 30;
    const min = new Date(now.getTime() - days * 86400000);
    const max = new Date(now.getTime() + days * 86400000);
    return tasks.filter((t) => {
      const d = new Date(t.status === 'completed' ? t.completed_at || t.deadline : t.deadline);
      return d >= min && d <= max;
    });
  }, [tasks, range]);

  const stats = useMemo(() => {
    const total = scopedTasks.length;
    const completed = scopedTasks.filter((t) => t.status === 'completed').length;
    const overdue = scopedTasks.filter((t) => t.status !== 'completed' && t.days_left < 0).length;
    const inProgress = scopedTasks.filter((t) => t.status === 'in_progress' && t.days_left >= 0).length;
    const todo = scopedTasks.filter((t) => t.status === 'active' && t.days_left >= 0).length;
    const rate = total ? Math.round((completed / total) * 100) : 0;

    // Weekly trend (last 4 weeks)
    const now = new Date();
    const weeks = Array.from({ length: 4 }, (_, idx) => {
      const wIdx = 3 - idx;
      const start = new Date(now.getTime() - (wIdx + 1) * 7 * 86400000);
      const end = new Date(now.getTime() - wIdx * 7 * 86400000);
      const comp = scopedTasks.filter((t) => {
        if (t.status !== 'completed' || !t.completed_at) return false;
        const c = new Date(t.completed_at);
        return c >= start && c < end;
      }).length;
      const rem = scopedTasks.filter((t) => {
        if (t.status === 'completed') return false;
        const d = new Date(t.deadline);
        return d >= start && d < end;
      }).length;
      return { label: wIdx === 0 ? 'This wk' : `W-${wIdx}`, completed: comp, remaining: rem };
    });

    // Upcoming workload (next 4 weeks)
    const workload = Array.from({ length: 4 }, (_, i) => {
      const start = new Date(now.getTime() + i * 7 * 86400000);
      const end = new Date(now.getTime() + (i + 1) * 7 * 86400000);
      const list = tasks.filter((t) => {
        if (t.status === 'completed') return false;
        const d = new Date(t.deadline);
        return d >= start && d < end;
      });
      const hours = list.reduce((s, t) => s + Number(t.estimated_hours || 0), 0);
      return { label: i === 0 ? 'Next 7 days' : `Week ${i + 1}`, count: list.length, hours, high: hours >= 6 || list.length >= 3 };
    });

    // Subject performance
    const bySubject = subjects.map((s) => {
      const list = scopedTasks.filter((t) => t.subject_id === s.id);
      const done = list.filter((t) => t.status === 'completed').length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      return { ...s, total: list.length, done, pct };
    });

    // Priority distribution (active tasks)
    const active = scopedTasks.filter((t) => t.status !== 'completed');
    const priorities = [
      { key: 'high', label: 'High', count: active.filter((t) => t.priority_level === 'high').length, color: '#c5534b' },
      { key: 'medium', label: 'Medium', count: active.filter((t) => t.priority_level === 'medium').length, color: '#9c701d' },
      { key: 'low', label: 'Low', count: active.filter((t) => t.priority_level === 'low').length, color: '#63738b' },
    ];

    const bestWeek = [...weeks].sort((a, b) => b.completed - a.completed)[0];
    const topSubject = [...bySubject].sort((a, b) => b.total - a.total)[0];

    return { total, completed, overdue, inProgress, todo, rate, weeks, workload, bySubject, priorities, activeCount: active.length, bestWeek, topSubject };
  }, [scopedTasks, tasks, subjects]);

  const maxTrend = Math.max(4, ...stats.weeks.map((w) => Math.max(w.completed, w.remaining)));

  // Donut segments
  const donutSegments = [
    { label: 'To Do', count: stats.todo, color: '#63738b' },
    { label: 'In Progress', count: stats.inProgress, color: '#5354d9' },
    { label: 'Completed', count: stats.completed, color: '#288261' },
    { label: 'Overdue', count: stats.overdue, color: '#c5534b' },
  ];
  const donutTotal = Math.max(1, donutSegments.reduce((s, d) => s + d.count, 0));
  const r = 44;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <main className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xl font-semibold text-ink md:text-[26px]">{t.statsTitle}</p>
          <p className="text-[13px] text-ink-2">{t.statsSub}</p>
        </div>
        <FilterSelect value={range} onChange={setRange} options={RANGE_OPTIONS} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <SummaryCard label={t.totalTasks} icon={icons.layers} value={stats.total} hint="in selected period" />
        <SummaryCard label={t.completedTasks} icon={icons.circleCheckMetric} value={stats.completed} hint={`${stats.rate}% done`} hintClass="text-done" />
        <SummaryCard label={t.completionRate} icon={icons.chartPie} value={`${stats.rate}%`} hint={`${stats.completed} of ${stats.total} tasks`} />
        <SummaryCard label={t.overdueTasks} icon={icons.clock} value={stats.overdue} hint={stats.overdue ? 'needs attention' : 'all on track'} hintClass={stats.overdue ? 'text-high' : 'text-done'} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">{t.completionTrend}</h2>
            <div className="flex items-center gap-4 text-[11px] text-ink-2">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-xs bg-brand" /> Completed</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-xs bg-brand-muted" /> Remaining</span>
            </div>
          </div>
          <div className="flex h-44 items-end justify-around gap-4 border-b border-line pt-4 pb-2">
            {stats.weeks.map((w) => (
              <div key={w.label} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-32 items-end gap-1.5">
                  <div className="w-6 rounded-t bg-brand transition-all" style={{ height: Math.max(4, (w.completed / maxTrend) * 120) }} title={`Completed: ${w.completed}`} />
                  <div className="w-6 rounded-t bg-brand-muted transition-all" style={{ height: Math.max(4, (w.remaining / maxTrend) * 120) }} title={`Remaining: ${w.remaining}`} />
                </div>
                <span className="text-[11px] text-ink-3">{w.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-sm font-semibold text-ink">{t.taskDistribution}</h2>
          <div className="flex items-center gap-5 py-2">
            <svg width="116" height="116" viewBox="0 0 116 116" className="shrink-0">
              <circle cx="58" cy="58" r={r} fill="none" stroke="#eceef5" strokeWidth="14" />
              {donutSegments.map((seg) => {
                const len = (seg.count / donutTotal) * circ;
                const el = (
                  <circle
                    key={seg.label}
                    cx="58"
                    cy="58"
                    r={r}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${len} ${circ - len}`}
                    strokeDashoffset={-offset}
                    transform="rotate(-90 58 58)"
                  />
                );
                offset += len;
                return el;
              })}
              <text x="58" y="62" textAnchor="middle" className="fill-ink text-base font-semibold">{stats.total}</text>
            </svg>
            <div className="flex flex-1 flex-col gap-2.5">
              {donutSegments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink-2">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                    {seg.label}
                  </span>
                  <span className="font-semibold text-ink">{seg.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-sm font-semibold text-ink">{t.workloadOverview}</h2>
          <div className="flex flex-col gap-3">
            {stats.workload.map((w) => (
              <div key={w.label} className={`flex items-center justify-between rounded-lg border p-3 ${w.high ? 'border-high/30 bg-high-bg/50' : 'border-line bg-canvas'}`}>
                <div>
                  <p className="text-xs font-medium text-ink">{w.label}</p>
                  <p className="text-[11px] text-ink-3">{w.count} assignment{w.count === 1 ? '' : 's'}</p>
                </div>
                <div className="text-right">
                  <p className={`text-xs font-semibold ${w.high ? 'text-high' : 'text-ink'}`}>{w.hours}h</p>
                  {w.high && <span className="text-[10px] font-medium text-high">High workload</span>}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-sm font-semibold text-ink">{t.subjectPerformance}</h2>
          <div className="flex flex-col gap-3.5">
            {stats.bySubject.map((s) => (
              <div key={s.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-ink">{s.name}</span>
                  <span className="shrink-0 text-[11px] text-ink-2">{s.done}/{s.total} ({s.pct}%)</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-track">
                  <div className="h-2 rounded-full" style={{ width: `${s.pct}%`, backgroundColor: s.color || '#5354d9' }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="text-sm font-semibold text-ink">{t.priorityDistribution}</h2>
            <div className="flex flex-col gap-3">
              {stats.priorities.map((p) => {
                const pct = stats.activeCount ? Math.round((p.count / stats.activeCount) * 100) : 0;
                return (
                  <div key={p.key} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-ink-2">{p.label}</span>
                      <span className="font-medium text-ink">{p.count} tasks</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-track">
                      <div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: p.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="flex flex-col gap-3 border-brand-line bg-brand-soft/40 p-5">
            <h2 className="text-sm font-semibold text-ink">{t.productivityInsights}</h2>
            <ul className="flex flex-col gap-2 text-xs text-ink-2">
              <li>• Most productive week: <strong className="text-ink">{stats.bestWeek?.label}</strong> ({stats.bestWeek?.completed} completed)</li>
              {stats.topSubject && (
                <li>• Highest workload subject: <strong className="text-ink">{stats.topSubject.name}</strong> ({stats.topSubject.total} tasks)</li>
              )}
              <li>• Overdue assignments: <strong className={stats.overdue ? 'text-high' : 'text-done'}>{stats.overdue}</strong></li>
              <li>• Average completion rate: <strong className="text-ink">{stats.rate}%</strong></li>
            </ul>
          </Card>
        </div>
      </div>
    </main>
  );
}
