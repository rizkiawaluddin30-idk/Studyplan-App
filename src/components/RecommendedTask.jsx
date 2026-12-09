import { icons } from '../assets/icons';
import { getT } from '../i18n';
import { Button, Card, PriorityBadge } from './ui';
import { dueLabel, isUrgent } from '../utils/format';

const DIFF = { low: 'Low difficulty', medium: 'Medium difficulty', high: 'High difficulty' };

export default function RecommendedTask({ task, lang = 'en', onView }) {
  const t = getT(lang).dashboard;
  if (!task) {
    return (
      <Card className="flex h-[242px] flex-col items-center justify-center gap-2 border-brand-line p-[22px]">
        <img src={icons.listStart} alt="" className="size-[18px]" />
        <p className="text-sm font-semibold text-ink">{t.nothingTitle}</p>
        <p className="text-xs text-ink-3">{t.nothingSub}</p>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col gap-[17px] border-brand-line p-[22px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={icons.listStart} alt="" className="size-[18px]" />
          <h2 className="text-sm font-semibold text-ink">{t.recTitle}</h2>
        </div>
        <p className="flex items-baseline gap-[5px]">
          <span className="text-base text-brand">{task.priority_score}</span>
          <span className="text-[11px] text-ink-3">{t.priorityScore}</span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-[7px]">
          <p className="truncate text-[21px] font-semibold text-ink">{task.title}</p>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-ink-2">{task.subject_name}</span>
            <span className="text-ink-3">·</span>
            <span className={isUrgent(task) ? 'text-high' : 'text-ink-2'}>{dueLabel(task)}</span>
          </div>
        </div>
        <PriorityBadge level={task.priority_level} />
      </div>

      <div className="rounded-md bg-brand-soft px-3 py-2.5 text-xs leading-[1.5] text-ink-2">
        <span className="font-semibold text-brand">{t.whyTask} </span>
        {task.reason}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-[11px] text-ink-2">
          <span className="flex items-center gap-1.5">
            <img src={icons.clockSmall} alt="" className="size-3.5" />
            {task.estimated_hours}h estimated
          </span>
          <span>{DIFF[task.difficulty]}</span>
          <span>{task.weight_percent}% of grade</span>
        </div>
        <Button size="sm" icon={icons.arrowUpRightWhite} onClick={() => onView(task)}>
          {t.viewTask}
        </Button>
      </div>
    </Card>
  );
}
