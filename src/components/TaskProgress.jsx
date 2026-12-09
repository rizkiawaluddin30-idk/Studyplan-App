import { icons } from '../assets/icons';
import { getT } from '../i18n';
import { Card, PriorityBadge, ProgressIndicator } from './ui';
import { completedWhen } from '../utils/format';

export default function TaskProgress({ summary, latest, lang = 'en', onOpen }) {
  const t = getT(lang).dashboard;
  const remaining = summary.total - summary.completed;
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">{t.progressTitle}</h2>
        <span className="text-[11px] text-ink-3">{t.thisSemester}</span>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[26px] font-semibold text-ink">{summary.completionRate}%</span>
          <span className="text-[11px] text-ink-3">
            {t.ofCompleted(summary.completed, summary.total)}
          </span>
        </div>
        <ProgressIndicator value={summary.completionRate} />
        <div className="flex justify-between text-[11px] text-ink-2">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-[3px] bg-brand" />
            {t.completedCount(summary.completed)}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-[3px] bg-remaining" />
            {t.remainingCount(remaining)}
          </span>
        </div>
      </div>
      <div className="h-px w-full bg-line" />
      <div className="flex flex-col gap-[9px]">
        <p className="text-[10px] text-ink-3">{t.latestCompleted}</p>
        {latest.length === 0 && <p className="text-[11px] text-ink-3">{t.noCompleted}</p>}
        {latest.map((t) => (
          <button key={t.id} type="button" onClick={() => onOpen(t)} className="flex w-full items-center gap-2 rounded-md text-left hover:bg-hover">
            <img src={icons.circleCheckDone} alt="" className="size-4 shrink-0" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-[11px] text-ink-2 line-through">{t.title}</span>
              <span className="text-[10px] text-ink-3">
                {t.subject_name} · {completedWhen(t.completed_at)}
              </span>
            </span>
            <PriorityBadge level="completed" />
          </button>
        ))}
      </div>
    </Card>
  );
}
