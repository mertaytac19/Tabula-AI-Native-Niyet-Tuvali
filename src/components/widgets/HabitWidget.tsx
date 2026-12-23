import { Flame, Minus, Plus } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type HabitWidgetData = Extract<CanvasWidget, { type: 'habit' }>;

export function HabitWidget({
  widget,
  onUpdateProps,
  readOnly,
}: {
  widget: HabitWidgetData;
  onUpdateProps: (nextProps: HabitWidgetData['props']) => void;
  readOnly?: boolean;
}) {
  const accent = ACCENT_STYLES[widget.accent];
  const { current, target, step, unit, streakDays } = widget.props;
  const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
  const completed = current >= target;

  const adjust = (delta: number) => {
    if (readOnly) return;
    const next = Math.max(0, Math.min(target * 5, Number((current + delta).toFixed(2))));
    onUpdateProps({
      ...widget.props,
      current: next,
    });
  };

  const segments = Math.min(10, Math.max(4, Math.round(target / step)));
  const filledSegments = Math.min(segments, Math.round((current / target) * segments));

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div className="flex items-baseline justify-between">
        <div>
          <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {current}
          </span>
          <span className="ml-1 text-xs text-[var(--text-muted)]">
            / {target} {unit}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${accent.badgeBg} ${accent.badgeText}`}
        >
          <Flame className="h-3 w-3" /> {streakDays} gün
        </span>
      </div>

      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}>
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            className={`h-2.5 rounded-full transition-all duration-300 ${
              i < filledSegments ? accent.barFill : 'bg-[var(--bg-surface-subtle)]'
            }`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          {completed ? 'Günlük hedef tamamlandı!' : `İlerleme %${pct}`}
        </span>
        {!readOnly && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjust(-step)}
              aria-label="Azalt"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-subtle)]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => adjust(step)}
              aria-label="Artır"
              className={`flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-white hover:opacity-90 ${accent.barFill}`}
            >
              <Plus className="h-3.5 w-3.5" /> {step}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
