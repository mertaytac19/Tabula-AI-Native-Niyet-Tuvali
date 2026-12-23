import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type PomodoroWidgetData = Extract<CanvasWidget, { type: 'pomodoro' }>;

export function PomodoroWidget({
  widget,
  onUpdateProps,
  readOnly,
}: {
  widget: PomodoroWidgetData;
  onUpdateProps: (nextProps: PomodoroWidgetData['props']) => void;
  readOnly?: boolean;
}) {
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const totalSeconds =
    phase === 'focus' ? widget.props.focusMinutes * 60 : widget.props.breakMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const accent = ACCENT_STYLES[widget.accent];

  useEffect(() => {
    setRunning(false);
    setSecondsLeft(
      phase === 'focus' ? widget.props.focusMinutes * 60 : widget.props.breakMinutes * 60
    );
  }, [widget.props.focusMinutes, widget.props.breakMinutes, phase]);

  useEffect(() => {
    if (!running || readOnly) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (phase === 'focus') {
            onUpdateProps({
              ...widget.props,
              sessionsCompleted: widget.props.sessionsCompleted + 1,
            });
            setPhase('break');
            return widget.props.breakMinutes * 60;
          }
          setPhase('focus');
          return widget.props.focusMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, readOnly, phase, widget.props, onUpdateProps]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = 1 - secondsLeft / Math.max(1, totalSeconds);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex h-full flex-col items-center justify-between gap-2">
      <div className="flex w-full items-center justify-between text-[11px]">
        <div className="flex rounded-lg bg-[var(--bg-surface-subtle)] p-0.5">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setPhase('focus')}
            className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
              phase === 'focus'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Odak ({widget.props.focusMinutes}dk)
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setPhase('break')}
            className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
              phase === 'break'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Mola ({widget.props.breakMinutes}dk)
          </button>
        </div>
        <span className="font-mono-num text-[var(--text-muted)]">
          {widget.props.sessionsCompleted}/{widget.props.goalSessions} tur
        </span>
      </div>

      <div className="relative flex items-center justify-center">
        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth="6"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={accent.stroke}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono-num text-2xl font-semibold">
            {mins}:{secs}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            {phase === 'focus' ? 'Odaklan' : 'Dinlen'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={readOnly}
          onClick={() => setRunning((r) => !r)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 ${accent.barFill}`}
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Duraklat' : 'Başlat'}
        </button>
        <button
          type="button"
          disabled={readOnly}
          onClick={() => {
            setRunning(false);
            setSecondsLeft(totalSeconds);
          }}
          aria-label="Sıfırla"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
