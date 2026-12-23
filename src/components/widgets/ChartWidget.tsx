import { useState } from 'react';
import type { CanvasWidget } from '../../schemas/widgetSchema';
import { ACCENT_STYLES } from './accentStyles';

type ChartWidgetData = Extract<CanvasWidget, { type: 'chart' }>;

export function ChartWidget({ widget }: { widget: ChartWidgetData }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const accent = ACCENT_STYLES[widget.accent];
  const data = widget.props.data;
  const maxVal = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const avg = data.length > 0 ? total / data.length : 0;

  const width = 420;
  const height = 165;
  const padX = 28;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padX + plotW / 2
        : padX + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (Math.max(0, d.value) / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`
      : '';

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const unitSuffix = widget.props.unit ? ` ${widget.props.unit}` : '';

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <span className="text-[var(--text-muted)]">
            Toplam:{' '}
            <strong className="font-mono-num text-[var(--text-primary)]">
              {Number(total.toFixed(1))}
              {unitSuffix}
            </strong>
          </span>
          <span className="text-[var(--text-muted)]">
            Ort:{' '}
            <strong className="font-mono-num text-[var(--text-primary)]">
              {Number(avg.toFixed(1))}
              {unitSuffix}
            </strong>
          </span>
        </div>
        {activePoint && (
          <span className={`rounded-md px-2 py-0.5 font-mono-num text-[11px] font-semibold ${accent.badgeBg} ${accent.badgeText}`}>
            {activePoint.label}: {activePoint.value}
            {unitSuffix}
          </span>
        )}
      </div>

      <div className="flex-1 min-h-0">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={widget.title}
        >
          {/* Horizontal grid guides */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + plotH * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeDasharray="3 3"
              />
            );
          })}

          {widget.props.chartType === 'bar' ? (
            data.map((d, idx) => {
              const slotW = plotW / data.length;
              const barW = Math.min(38, slotW * 0.62);
              const barH = (Math.max(0, d.value) / maxVal) * plotH;
              const x = padX + idx * slotW + (slotW - barW) / 2;
              const y = padTop + plotH - barH;
              const isHover = hoveredIdx === idx;
              return (
                <g
                  key={`${d.label}-${idx}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(4, barH)}
                    rx="6"
                    fill={accent.stroke}
                    fillOpacity={isHover ? 1 : 0.8}
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 5}
                    textAnchor="middle"
                    fontSize="10"
                    fill="currentColor"
                    fillOpacity={isHover ? 0.95 : 0.55}
                    className="font-mono-num"
                  >
                    {d.value}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fill="currentColor"
                    fillOpacity="0.65"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })
          ) : (
            <g>
              {widget.props.chartType === 'area' && (
                <path d={areaPath} fill={accent.stroke} fillOpacity="0.16" />
              )}
              <path
                d={linePath}
                fill="none"
                stroke={accent.stroke}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {points.map((p, idx) => (
                <g
                  key={`${p.label}-${idx}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={hoveredIdx === idx ? 5.5 : 4}
                    fill="var(--bg-surface)"
                    stroke={accent.stroke}
                    strokeWidth="2.5"
                  />
                  <text
                    x={p.x}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fill="currentColor"
                    fillOpacity="0.65"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
