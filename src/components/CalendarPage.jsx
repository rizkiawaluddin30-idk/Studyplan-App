import { useMemo, useState } from 'react';
import { icons } from '../assets/icons';
import { getT } from '../i18n';
import { Button, Card, PriorityBadge } from './ui';
import { dueLabel, isUrgent } from '../utils/format';

const PILL = {
  high: 'bg-high-bg text-high border-high/20',
  medium: 'bg-medium-bg text-medium border-medium/20',
  low: 'bg-low-bg text-low border-low/20',
  completed: 'bg-done-bg text-done border-done/20 line-through',
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function CalendarPage({ tasks, upcoming, lang = 'en', onAdd, onOpenTask }) {
  const t = getT(lang).pages;
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(() => dateKey(today));

  const tasksByDay = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      const k = dateKey(new Date(t.deadline));
      if (!map[k]) map[k] = [];
      map[k].push(t);
    }
    return map;
  }, [tasks]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    const start = new Date(year, month, 1 - offset);

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        date: d,
        key: dateKey(d),
        inMonth: d.getMonth() === month,
        isToday: dateKey(d) === dateKey(today),
      };
    });
  }, [cursor, today]);

  const shiftMonth = (delta) =>
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));

  const goToday = () => {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(dateKey(today));
  };

  const selectedDate = useMemo(() => new Date(`${selected}T00:00:00`), [selected]);
  const selectedTasks = tasksByDay[selected] || [];
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const selectedLabel = selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex h-16 items-center justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-[26px] font-semibold text-ink">{t.calendarTitle}</p>
          <p className="text-[13px] text-ink-2">{t.calendarSub}</p>
        </div>
        <Button icon={icons.plus} onClick={onAdd}>{t.addTask}</Button>
      </div>

      <div className="flex items-start gap-6">
        <Card className="min-w-0 flex-1 overflow-hidden">
          <div className="flex h-16 items-center justify-between border-b border-line px-5">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-ink">{monthLabel}</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="flex size-7 items-center justify-center rounded-md border border-line bg-white hover:bg-hover"
                >
                  <img src={icons.chevronLeft} alt="" className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="flex size-7 items-center justify-center rounded-md border border-line bg-white hover:bg-hover"
                >
                  <img src={icons.chevronRight} alt="" className="size-3.5" />
                </button>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={goToday}>{t.today}</Button>
          </div>

          <div className="grid grid-cols-7 border-b border-line bg-sidebar">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-3 py-2.5 text-[11px] font-medium text-ink-2">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {cells.map((c, idx) => {
              const list = tasksByDay[c.key] || [];
              const isSelected = selected === c.key;
              return (
                <div
                  key={c.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(c.key)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelected(c.key)}
                  className={`flex min-h-[104px] cursor-pointer flex-col gap-1.5 border-b border-line p-2 transition-colors ${
                    idx % 7 !== 6 ? 'border-r' : ''
                  } ${isSelected ? 'bg-brand-soft/45' : c.inMonth ? 'bg-white hover:bg-hover' : 'bg-canvas/70 hover:bg-hover'}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex size-6 items-center justify-center rounded-full text-xs ${
                        c.isToday
                          ? 'bg-brand font-semibold text-white'
                          : isSelected
                            ? 'bg-brand-soft font-semibold text-brand'
                            : c.inMonth
                              ? 'text-ink'
                              : 'text-ink-3'
                      }`}
                    >
                      {c.date.getDate()}
                    </span>
                    {list.length > 2 && <span className="text-[10px] text-ink-3">+{list.length - 2}</span>}
                  </div>
                  <div className="flex flex-col gap-1">
                    {list.slice(0, 2).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTask(t);
                        }}
                        className={`truncate rounded border px-1.5 py-0.5 text-left text-[10px] font-medium ${PILL[t.priority_level] || PILL.low}`}
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="flex w-[340px] shrink-0 flex-col gap-5">
          <Card className="flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">{selectedLabel}</h2>
                <p className="mt-0.5 text-[11px] text-ink-3">
                  {selectedTasks.length} task{selectedTasks.length === 1 ? '' : 's'} due
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={onAdd}>+ Add</Button>
            </div>

            {selectedTasks.length === 0 ? (
              <p className="rounded-lg bg-canvas px-3 py-6 text-center text-xs text-ink-3">
                No deadlines on this date.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {selectedTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onOpenTask(t)}
                    className="flex flex-col gap-2 rounded-lg border border-line bg-white p-3 text-left transition-colors hover:bg-hover"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-[13px] font-medium ${t.status === 'completed' ? 'text-ink-2 line-through' : 'text-ink'}`}>
                        {t.title}
                      </p>
                      <PriorityBadge level={t.priority_level} />
                    </div>
                    <p className="text-[11px] text-ink-2">{t.subject_name}</p>
                    <p className={`text-[10px] ${t.status !== 'completed' && isUrgent(t) ? 'text-high' : 'text-ink-3'}`}>
                      {dueLabel(t)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-sm font-semibold text-ink">{t.upcomingDeadlines}</h2>
            {upcoming.length === 0 ? (
              <p className="text-xs text-ink-3">No upcoming deadlines.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {upcoming.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onOpenTask(t)}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-hover"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ink">{t.title}</p>
                      <p className="truncate text-[10px] text-ink-3">{t.subject_name}</p>
                    </div>
                    <PriorityBadge level={t.priority_level} />
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
