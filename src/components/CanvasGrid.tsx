import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  GRID_COLS,
  GRID_GAP,
  GRID_ROW_HEIGHT,
  clampRectToGrid,
  computeCanvasRows,
  type GridRect,
} from '../engine/gridEngine';
import type { CanvasWidget } from '../schemas/widgetSchema';
import { WidgetFrame, type PreviewMode } from './WidgetFrame';

export interface PendingPreview {
  mode: Exclude<PreviewMode, null>;
  summary: string;
  widget: CanvasWidget;
  targetWidgetId?: string;
}

interface CanvasGridProps {
  widgets: CanvasWidget[];
  pendingPreview: PendingPreview | null;
  focusedWidgetId: string | null;
  onMoveOrResize: (widgetId: string, rect: GridRect) => void;
  onUpdateProps: (widgetId: string, nextProps: CanvasWidget['props']) => void;
  onToggleLock: (widgetId: string) => void;
  onSelectRefine: (widget: CanvasWidget) => void;
  onDelete: (widgetId: string) => void;
  onConfirmPreview: () => void;
  onRejectPreview: () => void;
  onSuggestPrompt: (text: string) => void;
}

const STARTER_INTENTS = [
  'Final sınavıma 15 Ocak 2027 09:00 geri sayım koy',
  'Bugünkü yapılacaklarım: Raporu bitir, Demo çek, GitHub push at',
  'İstanbul hava durumu',
  '25 dakikalık pomodoro odaklanma sayacı',
  'Haftalık çalışma saatlerim grafiği: Pzt 3, Sal 5, Çar 4, Per 6, Cum 5',
];

interface InteractionState {
  kind: 'drag' | 'resize';
  widgetId: string;
  startClientX: number;
  startClientY: number;
  origin: GridRect;
  current: GridRect;
  colWidth: number;
}

export function CanvasGrid({
  widgets,
  pendingPreview,
  focusedWidgetId,
  onMoveOrResize,
  onUpdateProps,
  onToggleLock,
  onSelectRefine,
  onDelete,
  onConfirmPreview,
  onRejectPreview,
  onSuggestPrompt,
}: CanvasGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1120);
  const [interaction, setInteraction] = useState<InteractionState | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => setContainerWidth(Math.max(320, el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isCompactViewport = containerWidth < 740;
  const colWidth = (containerWidth - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS;

  const rectToStyle = useCallback(
    (rect: GridRect, isPreviewCard = false): React.CSSProperties => {
      if (isCompactViewport) {
        return {
          position: 'relative',
          width: '100%',
          minHeight: `${rect.h * 92}px`,
        };
      }
      const pixelHeight = rect.h * GRID_ROW_HEIGHT + (rect.h - 1) * GRID_GAP;
      return {
        position: 'absolute',
        left: `${rect.x * (colWidth + GRID_GAP)}px`,
        top: `${rect.y * (GRID_ROW_HEIGHT + GRID_GAP)}px`,
        width: `${rect.w * colWidth + (rect.w - 1) * GRID_GAP}px`,
        ...(isPreviewCard
          ? { minHeight: `${pixelHeight + 56}px`, height: 'auto' }
          : { height: `${pixelHeight}px` }),
        transition: interaction?.widgetId
          ? undefined
          : 'left 160ms ease, top 160ms ease, width 160ms ease, height 160ms ease',
      };
    },
    [colWidth, isCompactViewport, interaction?.widgetId]
  );

  const startDrag = useCallback(
    (e: React.PointerEvent, widget: CanvasWidget) => {
      if (isCompactViewport || widget.locked) return;
      e.preventDefault();
      const origin: GridRect = { x: widget.x, y: widget.y, w: widget.w, h: widget.h };
      setInteraction({
        kind: 'drag',
        widgetId: widget.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origin,
        current: origin,
        colWidth,
      });
    },
    [colWidth, isCompactViewport]
  );

  const startResize = useCallback(
    (e: React.PointerEvent, widget: CanvasWidget) => {
      if (isCompactViewport || widget.locked) return;
      e.preventDefault();
      e.stopPropagation();
      const origin: GridRect = { x: widget.x, y: widget.y, w: widget.w, h: widget.h };
      setInteraction({
        kind: 'resize',
        widgetId: widget.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origin,
        current: origin,
        colWidth,
      });
    },
    [colWidth, isCompactViewport]
  );

  const interactionRef = useRef<InteractionState | null>(null);
  interactionRef.current = interaction;

  useEffect(() => {
    if (!interaction) return;
    const activeWidget = widgets.find((w) => w.id === interaction.widgetId);
    if (!activeWidget) return;

    const handleMove = (e: PointerEvent) => {
      const cur = interactionRef.current;
      if (!cur) return;
      const dxPx = e.clientX - cur.startClientX;
      const dyPx = e.clientY - cur.startClientY;
      const stepX = cur.colWidth + GRID_GAP;
      const stepY = GRID_ROW_HEIGHT + GRID_GAP;
      const dCols = Math.round(dxPx / stepX);
      const dRows = Math.round(dyPx / stepY);

      const desired: GridRect =
        cur.kind === 'drag'
          ? {
              x: cur.origin.x + dCols,
              y: cur.origin.y + dRows,
              w: cur.origin.w,
              h: cur.origin.h,
            }
          : {
              x: cur.origin.x,
              y: cur.origin.y,
              w: cur.origin.w + dCols,
              h: cur.origin.h + dRows,
            };

      const clamped = clampRectToGrid(desired, activeWidget.type);
      setInteraction((prev) => (prev ? { ...prev, current: clamped } : null));
    };

    const handleUp = () => {
      const finalState = interactionRef.current;
      setInteraction(null);
      if (finalState) {
        onMoveOrResize(activeWidget.id, finalState.current);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [interaction?.widgetId, interaction?.kind, widgets, onMoveOrResize]);

  // Build visible widget list: replace target widget in-place when previewing an update/delete
  const displayWidgets: Array<{
    widget: CanvasWidget;
    previewMode: PreviewMode;
    previewSummary?: string;
  }> = [];

  for (const w of widgets) {
    if (
      pendingPreview &&
      (pendingPreview.mode === 'update' || pendingPreview.mode === 'delete') &&
      pendingPreview.targetWidgetId === w.id
    ) {
      displayWidgets.push({
        widget: pendingPreview.widget,
        previewMode: pendingPreview.mode,
        previewSummary: pendingPreview.summary,
      });
    } else {
      displayWidgets.push({ widget: w, previewMode: null });
    }
  }

  if (pendingPreview && pendingPreview.mode === 'create') {
    displayWidgets.push({
      widget: pendingPreview.widget,
      previewMode: 'create',
      previewSummary: pendingPreview.summary,
    });
  }

  const allRects = displayWidgets.map((d) =>
    interaction?.widgetId === d.widget.id ? interaction.current : d.widget
  );
  const totalRows = computeCanvasRows(allRects, 5);
  const canvasHeight = totalRows * (GRID_ROW_HEIGHT + GRID_GAP);
  const isBlankCanvas = widgets.length === 0 && !pendingPreview;

  return (
    <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 pt-6 pb-44 sm:px-8">
      <div
        ref={containerRef}
        data-testid="canvas-grid"
        className={`relative w-full ${isCompactViewport ? 'flex flex-col gap-4' : ''}`}
        style={isCompactViewport ? undefined : { minHeight: `${canvasHeight}px` }}
      >
        {/* Z2: True Blank Canvas Empty State — ZERO pre-placed widgets */}
        {isBlankCanvas && (
          <div
            data-testid="empty-canvas-state"
            className="flex min-h-[58vh] flex-col items-center justify-center text-center"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#d95d39]" />
              <span>Tabula Rasa · 0 kutu</span>
            </div>
            <h1 className="font-editorial text-4xl tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Tuvalin bomboş.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Sayfada henüz hiçbir şey yok. Aşağıdaki çubuğa ne görmek istediğini yaz veya sesle
              söyle — yapay zekâ niyetini şema-doğrulamalı bir kutuya dönüştürsün.
            </p>

            {/* Quick prompt fillers (only populate input; never auto-add boxes!) */}
            <div className="mt-7 flex max-w-2xl flex-wrap items-center justify-center gap-2">
              {STARTER_INTENTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSuggestPrompt(prompt)}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3.5 py-1.5 text-xs text-[var(--text-secondary)] transition-all hover:border-[#d95d39]/50 hover:text-[var(--text-primary)] hover:shadow-xs"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Blueprint Ghost Shadow while dragging or resizing */}
        {interaction && !isCompactViewport && (
          <div
            aria-hidden="true"
            style={rectToStyle(interaction.current)}
            className="pointer-events-none z-0 rounded-2xl border-2 border-dashed border-[#d95d39]/55 bg-[#d95d39]/[0.06]"
          />
        )}

        {/* Widgets & Active Preview */}
        {displayWidgets.map(({ widget, previewMode, previewSummary }) => {
          const isInteracting = interaction?.widgetId === widget.id;
          const activeRect: GridRect = isInteracting
            ? interaction.current
            : { x: widget.x, y: widget.y, w: widget.w, h: widget.h };

          return (
            <WidgetFrame
              key={previewMode === 'create' ? 'pending-create-preview' : widget.id}
              widget={
                isInteracting
                  ? { ...widget, ...activeRect }
                  : widget
              }
              previewMode={previewMode}
              previewSummary={previewSummary}
              isFocusedForRefine={focusedWidgetId === widget.id}
              isInteracting={isInteracting}
              onStartDrag={startDrag}
              onStartResize={startResize}
              onUpdateProps={onUpdateProps}
              onToggleLock={onToggleLock}
              onSelectRefine={onSelectRefine}
              onDelete={onDelete}
              onConfirmPreview={previewMode ? onConfirmPreview : undefined}
              onRejectPreview={previewMode ? onRejectPreview : undefined}
              style={rectToStyle(activeRect, previewMode !== null)}
            />
          );
        })}
      </div>
    </main>
  );
}
