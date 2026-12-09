import { getT } from '../i18n';
import { Card, FilterSelect } from './ui';
import TaskRow from './TaskRow';

const RANGES = [
  { value: '7', label: 'Next 7 days' },
  { value: '14', label: 'Next 14 days' },
  { value: 'all', label: 'All upcoming' },
];

export default function UpcomingDeadlines({ tasks, subjects, lang = 'en', filters, onFilter, onToggle, onOpen, search }) {
  const t = getT(lang).dashboard;
  const ranges = [
    { value: '7', label: t.next7 },
    { value: '14', label: t.next14 },
    { value: 'all', label: t.allUpcoming },
  ];
  return (
    <Card className="flex min-h-[286px] flex-col overflow-hidden">
      <div className="flex h-[65px] items-center justify-between gap-3 px-5">
        <div className="flex items-center gap-[9px] whitespace-nowrap">
          <h2 className="text-sm font-semibold text-ink">{t.upcomingTitle}</h2>
          <span className="text-[11px] text-ink-3">
            {tasks.length} {lang === 'id' ? 'tugas' : `task${tasks.length === 1 ? '' : 's'}`} · {t.priorityRanked}
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          <FilterSelect
            value={filters.subject}
            onChange={(v) => onFilter({ ...filters, subject: v })}
            options={[{ value: '', label: t.allSubjects }, ...subjects.map((s) => ({ value: String(s.id), label: s.name }))]}
          />
          <FilterSelect value={filters.range} onChange={(v) => onFilter({ ...filters, range: v })} options={ranges} />
        </div>
      </div>
      {tasks.length === 0 ? (
        <p className="flex flex-1 items-center justify-center border-t border-line text-xs text-ink-3">
          {search ? `No tasks match "${search}".` : `${t.noDeadlines} 🎉`}
        </p>
      ) : (
        <div className="max-h-[330px] overflow-y-auto">
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} onToggle={onToggle} onOpen={onOpen} />
          ))}
        </div>
      )}
    </Card>
  );
}
