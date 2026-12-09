import { icons } from '../assets/icons';
import { PriorityBadge } from './ui';
import { relativeDeadline, isUrgent } from '../utils/format';

export default function TaskRow({ task, onToggle, onOpen }) {
  const done = task.status === 'completed';
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(task)}
      className="group flex h-[55px] w-full cursor-pointer items-center gap-3 border-t border-line bg-white px-5 transition-colors hover:bg-hover"
    >
      <button
        type="button"
        aria-label={done ? 'Mark as active' : 'Mark as completed'}
        onClick={(e) => {
          e.stopPropagation();
          onToggle(task);
        }}
        className={`flex size-[15px] shrink-0 items-center justify-center rounded border transition-colors ${
          done ? 'border-done bg-done' : 'border-line-strong bg-white group-hover:border-brand-line hover:border-brand'
        }`}
      >
        {done && <svg viewBox="0 0 12 12" className="size-2.5"><path d="M2.5 6.5l2.2 2L9.5 3.5" stroke="white" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <p className={`truncate text-[13px] ${done ? 'text-ink-2 line-through' : 'text-ink'}`}>{task.title}</p>
        <p className="truncate text-[11px] text-ink-3">
          {task.subject_name}&nbsp;&nbsp;·&nbsp;&nbsp;{task.estimated_hours}h estimated
        </p>
      </div>
      <div className="w-[74px] shrink-0">
        <PriorityBadge level={task.priority_level} />
      </div>
      <p className={`w-[70px] shrink-0 text-right text-[11px] ${isUrgent(task) && !done ? 'text-high' : 'text-ink-2'}`}>
        {relativeDeadline(task.days_left)}
      </p>
      <p className="w-6 shrink-0 text-right text-[11px] text-ink-3">{task.priority_score ?? '–'}</p>
      <span className="relative size-[13px] shrink-0">
        <img src={icons.chevronRight} alt="" className="absolute inset-0 size-[13px] group-hover:hidden" />
        <img src={icons.arrowUpRight} alt="" className="absolute inset-0 hidden size-[13px] group-hover:block" />
      </span>
    </div>
  );
}
