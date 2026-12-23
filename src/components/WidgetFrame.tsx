import { useState } from 'react';
import {
  Check,
  Code2,
  GripHorizontal,
  Lock,
  Pin,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { WIDGET_CONSTRAINTS, type CanvasWidget } from '../schemas/widgetSchema';
import { ACCENT_STYLES } from './widgets/accentStyles';
import { WidgetRenderer } from './widgets/WidgetRenderer';
import { ErrorBoundary } from './ErrorBoundary';

export type PreviewMode = 'create' | 'update' | 'delete' | null;

export interface WidgetFrameProps {
  widget: CanvasWidget;
  previewMode?: PreviewMode;
  previewSummary?: string;
  isFocusedForRefine?: boolean;
  isInteracting?: boolean;
  onStartDrag: (e: React.PointerEvent, widget: CanvasWidget) => void;
  onStartResize: (e: React.PointerEvent, widget: CanvasWidget) => void;
  onUpdateProps: (widgetId: string, nextProps: CanvasWidget['props']) => void;
  onToggleLock: (widgetId: string) => void;
  onSelectRefine: (widget: CanvasWidget) => void;
  onDelete: (widgetId: string) => void;
  onConfirmPreview?: () => void;
  onRejectPreview?: () => void;
  style?: React.CSSProperties;
}

export function WidgetFrame({
  widget,
  previewMode = null,
  previewSummary,
  isFocusedForRefine = false,
  isInteracting = false,
  onStartDrag,
  onStartResize,
  onUpdateProps,
  onToggleLock,
  onSelectRefine,
  onDelete,
  onConfirmPreview,
  onRejectPreview,
  style,
}: WidgetFrameProps) {
  const [showJson, setShowJson] = useState(false);
  const accent = ACCENT_STYLES[widget.accent];
  const meta = WIDGET_CONSTRAINTS[widget.type];
  const isPreview = previewMode !== null;

  const confirmQuestion =
    previewMode === 'create'
      ? 'Saklayayım mı?'
      : previewMode === 'update'
        ? 'Değişikliği saklayayım mı?'
        : 'Bu kutuyu sileyim mi?';

  const confirmLabel =
    previewMode === 'create'
      ? 'Evet, Sabitle'
      : previewMode === 'update'
        ? 'Evet, Güncelle'
        : 'Evet, Sil';

  const rejectLabel =
    previewMode === 'create'
      ? 'Hayır, Vazgeç'
      : previewMode === 'update'
        ? 'Hayır, Geri Al'
        : 'Hayır, Kalsın';

  return (
    <article
      data-testid={isPreview ? 'widget-preview-card' : `widget-card-${widget.id}`}
      data-widget-type={widget.type}
      data-widget-pos={`${widget.x},${widget.y},${widget.w},${widget.h}`}
      style={style}
      className={`group/card animate-card-enter flex flex-col rounded-2xl transition-shadow ${
        isPreview
          ? `widget-preview-halo border-2 border-dashed ${
              previewMode === 'delete'
                ? 'border-rose-500 bg-rose-50/90 dark:bg-rose-950/40'
                : 'border-[#d95d39] bg-[var(--bg-surface)]'
            } z-30`
          : `surface-card z-10 hover:border-[var(--border-strong)] ${
              isFocusedForRefine ? `ring-2 ${accent.ring}` : ''
            }`
      } ${isInteracting ? 'z-40 select-none shadow-2xl' : ''}`}
    >
      {/* Header & Drag Handle */}
      <header
        data-testid={`widget-drag-handle-${widget.id}`}
        onPointerDown={(e) => {
          if (isPreview || widget.locked) return;
          if ((e.target as HTMLElement).closest('button')) return;
          onStartDrag(e, widget);
        }}
        className={`flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3.5 py-2.5 ${
          !isPreview && !widget.locked ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accent.dot}`} />
          <h3 className="truncate text-[13px] font-semibold tracking-tight text-[var(--text-primary)]">
            {widget.title}
          </h3>
          {isPreview ? (
            <span className="shrink-0 rounded-full bg-[#d95d39]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#b94422] dark:text-[#f08b6c]">
              Önizleme
            </span>
          ) : (
            widget.w >= 4 && (
              <span className="hidden shrink-0 rounded-md bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)] sm:inline-block">
                {meta.labelTr}
                {widget.version > 1 ? ` · v${widget.version}` : ''}
              </span>
            )
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!isPreview && !widget.locked && (
            <GripHorizontal className="mr-1 h-3.5 w-3.5 text-[var(--text-muted)] opacity-50 transition-opacity group-hover/card:opacity-100" />
          )}

          <button
            type="button"
            onClick={() => setShowJson((s) => !s)}
            title="JSON Şemasını Göster"
            aria-label="JSON Şemasını Göster"
            className={`rounded-lg p-1.5 transition-colors ${
              showJson
                ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
          </button>

          {!isPreview && (
            <>
              <button
                type="button"
                data-testid={`widget-refine-${widget.id}`}
                onClick={() => onSelectRefine(widget)}
                title="Yapay zekâ ile iyileştir"
                aria-label="Kutuyu iyileştir"
                className={`rounded-lg p-1.5 transition-colors ${
                  isFocusedForRefine
                    ? `${accent.badgeBg} ${accent.badgeText}`
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                data-testid={`widget-lock-${widget.id}`}
                onClick={() => onToggleLock(widget.id)}
                title={widget.locked ? 'Konum kilidini aç' : 'Konumu kilitle (sabit)'}
                aria-label={widget.locked ? 'Konum kilidini aç' : 'Konumu kilitle'}
                className={`rounded-lg p-1.5 transition-colors ${
                  widget.locked
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {widget.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                data-testid={`widget-delete-${widget.id}`}
                onClick={() => onDelete(widget.id)}
                title="Kutuyu sil"
                aria-label="Kutuyu sil"
                className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="relative flex-1 overflow-hidden p-3.5">
        {showJson ? (
          <pre className="widget-scroll h-full overflow-auto rounded-xl bg-[var(--bg-surface-subtle)] p-2.5 font-mono-num text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {JSON.stringify(
              {
                type: widget.type,
                title: widget.title,
                x: widget.x,
                y: widget.y,
                w: widget.w,
                h: widget.h,
                accent: widget.accent,
                props: widget.props,
              },
              null,
              2
            )}
          </pre>
        ) : (
          <ErrorBoundary compact fallbackTitle={`"${widget.title}" güvenli moda alındı`}>
            <WidgetRenderer
              widget={widget}
              readOnly={isPreview}
              onUpdateWidgetProps={onUpdateProps}
            />
          </ErrorBoundary>
        )}
      </div>

      {/* Z4: Preview Confirmation Bar ("Saklayayım mı?") */}
      {isPreview && onConfirmPreview && onRejectPreview && (
        <div
          data-testid="preview-confirm-bar"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#d95d39]/40 bg-[#d95d39]/[0.07] px-3.5 py-2.5 rounded-b-2xl"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <Pin className="h-3.5 w-3.5 text-[#d95d39]" />
              <span>{confirmQuestion}</span>
            </div>
            {previewSummary && (
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {previewSummary}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid="reject-preview-widget"
              onClick={onRejectPreview}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" /> {rejectLabel}
            </button>
            <button
              type="button"
              data-testid="confirm-save-widget"
              onClick={onConfirmPreview}
              className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 ${
                previewMode === 'delete' ? 'bg-rose-600' : 'bg-[#d95d39]'
              }`}
            >
              <Check className="h-3.5 w-3.5" /> {confirmLabel}
            </button>
          </div>
        </div>
      )}

      {/* Resize Handle & Coordinate Readout (Z5) */}
      {!isPreview && !widget.locked && (
        <button
          type="button"
          data-testid={`widget-resize-handle-${widget.id}`}
          onPointerDown={(e) => onStartResize(e, widget)}
          title="Boyutlandırmak için sürükle"
          aria-label="Kutuyu boyutlandır"
          className="absolute right-1 bottom-1 flex h-6 w-6 cursor-nwse-resize items-end justify-end rounded-br-xl p-1 text-[var(--text-muted)] opacity-45 transition-opacity hover:opacity-100 group-hover/card:opacity-85"
        >
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
            <path
              d="M9.5 2.5L2.5 9.5M9.5 6L6 9.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}

      {isInteracting && (
        <div className="pointer-events-none absolute -top-3 right-3 rounded-full bg-[#18181b] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-white shadow dark:bg-white dark:text-[#18181b]">
          x:{widget.x} y:{widget.y} · {widget.w}×{widget.h}
        </div>
      )}
    </article>
  );
}
