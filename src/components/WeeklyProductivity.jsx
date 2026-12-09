import { getT } from '../i18n';
import { Card, FilterSelect } from './ui';
import { shortRange } from '../utils/format';

const PLOT = 90; // px for the top of the axis

export default function WeeklyProductivity({ weekly, week, lang = 'en', onWeek }) {
  const t = getT(lang).dashboard;
  const max = Math.max(3, ...weekly.days.map((d) => d.count));
  const ticks = [max, Math.round((max * 2) / 3), Math.round(max / 3), 0];

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">{t.weeklyTitle}</h2>
        <FilterSelect
          value={week}
          onChange={onWeek}
          options={[
            { value: '0', label: t.thisWeek },
            { value: '-1', label: t.lastWeek },
          ]}
        />
      </div>
      <p className="flex items-baseline gap-2">
        <span className="text-[26px] font-semibold text-ink">{weekly.total}</span>
        <span className="text-xs text-ink-3">{t.tasksCompleted}</span>
      </p>

      <div className="flex h-[124px] gap-2.5">
        <div className="flex h-[101px] w-2.5 flex-col justify-between text-[10px] text-ink-3">
          {ticks.map((t, i) => <span key={i}>{t}</span>)}
        </div>
        <div className="relative flex flex-1 justify-between">
          {[5, 35, 65, 95].map((top) => (
            <div key={top} className="absolute left-0 h-px w-full bg-line" style={{ top }} />
          ))}
          {weekly.days.map((d) => {
            const h = d.count ? Math.max(6, (d.count / max) * PLOT) : 3;
            const color = d.isToday ? 'bg-brand' : d.count && !d.isFuture ? 'bg-brand-muted' : 'bg-track';
            return (
              <div key={d.date} className="group relative z-10 flex w-8 flex-col items-center gap-[9px]">
                <div className="flex h-24 w-6 flex-col items-center justify-end">
                  <div className={`w-[23px] rounded-t transition-all duration-500 ${color}`} style={{ height: h }} />
                </div>
                <span className={`text-[10px] ${d.isToday ? 'text-brand' : 'text-ink-3'}`}>{d.label}</span>
                <span className="pointer-events-none absolute -top-6 rounded bg-ink px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-canvas shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
                  {d.count} done
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-ink-3">
        <span className="flex items-center gap-1.5">
          <span className="size-[7px] rounded-[2px] bg-brand" />
          {t.completedLegend}
        </span>
        <span>{shortRange(weekly.start, weekly.end)}</span>
      </div>
    </Card>
  );
}
