import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type ClockWidgetData = Extract<CanvasWidget, { type: 'clock' }>;

export function ClockWidget({ widget }: { widget: ClockWidgetData }) {
  const [now, setNow] = useState(() => new Date());
  const accent = ACCENT_STYLES[widget.accent];

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const tz = widget.props.timezone;
  let timeStr = '';
  let dateStr = '';
  let hoursNum = 0;
  let minsNum = 0;
  let secsNum = 0;

  try {
    timeStr = new Intl.DateTimeFormat('tr-TR', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: widget.props.showSeconds ? '2-digit' : undefined,
      hour12: widget.props.format === '12h',
    }).format(now);

    dateStr = new Intl.DateTimeFormat('tr-TR', {
      timeZone: tz,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(now);

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    }).formatToParts(now);
    hoursNum = parseInt(parts.find((p) => p.type === 'hour')?.value ?? '0', 10) % 12;
    minsNum = parseInt(parts.find((p) => p.type === 'minute')?.value ?? '0', 10);
    secsNum = parseInt(parts.find((p) => p.type === 'second')?.value ?? '0', 10);
  } catch {
    timeStr = now.toLocaleTimeString('tr-TR');
    dateStr = now.toLocaleDateString('tr-TR');
  }

  const hourAngle = hoursNum * 30 + minsNum * 0.5;
  const minAngle = minsNum * 6;
  const secAngle = secsNum * 6;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
      {widget.props.showAnalog && (
        <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="Analog saat">
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="2"
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const rad = ((i * 30 - 90) * Math.PI) / 180;
            const x1 = 50 + Math.cos(rad) * 38;
            const y1 = 50 + Math.sin(rad) * 38;
            const x2 = 50 + Math.cos(rad) * 43;
            const y2 = 50 + Math.sin(rad) * 43;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                strokeOpacity={i % 3 === 0 ? '0.65' : '0.25'}
                strokeWidth={i % 3 === 0 ? '2' : '1.2'}
                strokeLinecap="round"
              />
            );
          })}
          <line
            x1="50"
            y1="50"
            x2={50 + Math.sin((hourAngle * Math.PI) / 180) * 24}
            y2={50 - Math.cos((hourAngle * Math.PI) / 180) * 24}
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="50"
            y1="50"
            x2={50 + Math.sin((minAngle * Math.PI) / 180) * 34}
            y2={50 - Math.cos((minAngle * Math.PI) / 180) * 34}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {widget.props.showSeconds && (
            <line
              x1="50"
              y1="50"
              x2={50 + Math.sin((secAngle * Math.PI) / 180) * 37}
              y2={50 - Math.cos((secAngle * Math.PI) / 180) * 37}
              stroke={accent.stroke}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          )}
          <circle cx="50" cy="50" r="2.8" fill={accent.stroke} />
        </svg>
      )}

      <div className="font-mono-num text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
        {timeStr}
      </div>

      {widget.props.showDate && (
        <div className="text-xs text-[var(--text-secondary)]">{dateStr}</div>
      )}

      <div className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-subtle)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
        <Globe className="h-3 w-3" />
        <span>{widget.props.cityLabel}</span>
        <span className="opacity-60">· {tz}</span>
      </div>
    </div>
  );
}
