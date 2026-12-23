import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type CountdownWidgetData = Extract<CanvasWidget, { type: 'countdown' }>;

export function CountdownWidget({ widget }: { widget: CountdownWidgetData }) {
  const [now, setNow] = useState(() => Date.now());
  const accent = ACCENT_STYLES[widget.accent];

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = useMemo(() => Date.parse(widget.props.target), [widget.props.target]);
  const startedMs = useMemo(() => {
    if (widget.props.startedAt) return Date.parse(widget.props.startedAt);
    return Date.parse(widget.createdAt) - 7 * 86_400_000;
  }, [widget.props.startedAt, widget.createdAt]);

  const remainingMs = Math.max(0, targetMs - now);
  const finished = remainingMs <= 0;

  const days = Math.floor(remainingMs / 86_400_000);
  const hours = Math.floor((remainingMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remainingMs % 3_600_000) / 60_000);
  const seconds = Math.floor((remainingMs % 60_000) / 1000);

  const progressPct = useMemo(() => {
    const total = Math.max(1, targetMs - startedMs);
    const elapsed = Math.max(0, Math.min(total, now - startedMs));
    return Math.round((elapsed / total) * 100);
  }, [now, startedMs, targetMs]);

  const formattedTarget = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(targetMs));
    } catch {
      return widget.props.target;
    }
  }, [targetMs, widget.props.target]);

  const units = [
    { label: 'GÜN', value: String(days) },
    { label: 'SAAT', value: String(hours).padStart(2, '0') },
    { label: 'DK', value: String(minutes).padStart(2, '0') },
    ...(widget.props.showSeconds ? [{ label: 'SN', value: String(seconds).padStart(2, '0') }] : []),
  ];

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span className="truncate">{widget.props.subtitle || 'Hedef tarihe kalan süre'}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[11px]">
          <CalendarClock className="h-3.5 w-3.5" />
          {formattedTarget}
        </span>
      </div>

      {finished ? (
        <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500/10 py-3 text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm font-semibold">Hedef zaman geldi!</span>
        </div>
      ) : (
        <div
          className="grid flex-1 items-center gap-2"
          style={{ gridTemplateColumns: `repeat(${units.length}, minmax(0, 1fr))` }}
        >
          {units.map((u) => (
            <div
              key={u.label}
              className={`flex flex-col items-center justify-center rounded-xl py-2.5 ${accent.softBg}`}
            >
              <span className="font-mono-num text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[26px]">
                {u.value}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-wider text-[var(--text-muted)]">
                {u.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {widget.props.showProgress && (
        <div className="space-y-1" data-testid="countdown-progress">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">İlerleme durumu</span>
            <span className={`font-mono-num font-semibold ${accent.badgeText}`}>%{progressPct}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${accent.barFill}`}
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
