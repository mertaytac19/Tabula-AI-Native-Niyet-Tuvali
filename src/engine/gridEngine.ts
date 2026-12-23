import { WIDGET_CONSTRAINTS, type CanvasWidget, type WidgetType } from '../schemas/widgetSchema';

export const GRID_COLS = 12;
export const GRID_ROW_HEIGHT = 96;
export const GRID_GAP = 16;

export interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function rectsOverlap(a: GridRect, b: GridRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clampRectToGrid(rect: GridRect, type?: WidgetType): GridRect {
  const c = type ? WIDGET_CONSTRAINTS[type] : { minW: 2, minH: 2, maxW: GRID_COLS, maxH: 8 };
  const w = Math.max(c.minW, Math.min(c.maxW, Math.min(GRID_COLS, Math.round(rect.w))));
  const h = Math.max(c.minH, Math.min(c.maxH, Math.round(rect.h)));
  const x = Math.max(0, Math.min(GRID_COLS - w, Math.round(rect.x)));
  const y = Math.max(0, Math.min(60, Math.round(rect.y)));
  return { x, y, w, h };
}

export function hasCollision(
  candidate: GridRect,
  widgets: ReadonlyArray<Pick<CanvasWidget, 'id' | 'x' | 'y' | 'w' | 'h'>>,
  ignoreId?: string
): boolean {
  return widgets.some((w) => w.id !== ignoreId && rectsOverlap(candidate, w));
}

export function findNextAvailableSlot(
  w: number,
  h: number,
  widgets: ReadonlyArray<Pick<CanvasWidget, 'id' | 'x' | 'y' | 'w' | 'h'>>,
  hint: 'auto' | 'top-left' | 'top-right' | 'center' | 'bottom' = 'auto',
  ignoreId?: string
): { x: number; y: number } {
  const safeW = Math.max(2, Math.min(GRID_COLS, w));
  const safeH = Math.max(2, Math.min(8, h));

  const tryPos = (x: number, y: number): { x: number; y: number } | null => {
    const clampedX = Math.max(0, Math.min(GRID_COLS - safeW, x));
    const clampedY = Math.max(0, y);
    if (!hasCollision({ x: clampedX, y: clampedY, w: safeW, h: safeH }, widgets, ignoreId)) {
      return { x: clampedX, y: clampedY };
    }
    return null;
  };

  if (hint === 'top-right') {
    for (let y = 0; y < 40; y++) {
      const hit = tryPos(GRID_COLS - safeW, y);
      if (hit) return hit;
    }
  } else if (hint === 'center') {
    const centerX = Math.floor((GRID_COLS - safeW) / 2);
    for (let y = 0; y < 40; y++) {
      const hit = tryPos(centerX, y);
      if (hit) return hit;
    }
  } else if (hint === 'bottom') {
    const maxY = widgets.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
    const hit = tryPos(0, maxY);
    if (hit) return hit;
  }

  for (let y = 0; y < 50; y++) {
    for (let x = 0; x <= GRID_COLS - safeW; x++) {
      if (!hasCollision({ x, y, w: safeW, h: safeH }, widgets, ignoreId)) {
        return { x, y };
      }
    }
  }

  const maxY = widgets.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
  return { x: 0, y: maxY };
}

/**
 * Resolves a drop/resize position: keeps desired (x,y) if free; otherwise finds nearest free slot.
 */
export function resolveFreePosition(
  desired: GridRect,
  widgets: ReadonlyArray<Pick<CanvasWidget, 'id' | 'x' | 'y' | 'w' | 'h'>>,
  type: WidgetType,
  ignoreId?: string
): GridRect {
  const clamped = clampRectToGrid(desired, type);
  if (!hasCollision(clamped, widgets, ignoreId)) {
    return clamped;
  }

  // Spiral search around desired point to preserve user spatial intent
  let best: GridRect | null = null;
  let bestDist = Infinity;

  for (let dy = -3; dy <= 6; dy++) {
    for (let dx = -GRID_COLS; dx <= GRID_COLS; dx++) {
      const cx = clamped.x + dx;
      const cy = clamped.y + dy;
      if (cx < 0 || cy < 0 || cx + clamped.w > GRID_COLS) continue;
      const candidate: GridRect = { x: cx, y: cy, w: clamped.w, h: clamped.h };
      if (!hasCollision(candidate, widgets, ignoreId)) {
        const dist = dx * dx + dy * dy * 1.4;
        if (dist < bestDist) {
          bestDist = dist;
          best = candidate;
        }
      }
    }
  }

  if (best) return best;
  const fallback = findNextAvailableSlot(clamped.w, clamped.h, widgets, 'auto', ignoreId);
  return { ...clamped, ...fallback };
}

export function computeCanvasRows(
  widgets: ReadonlyArray<Pick<CanvasWidget, 'y' | 'h'>>,
  minRows = 5
): number {
  const maxBottom = widgets.reduce((acc, w) => Math.max(acc, w.y + w.h), 0);
  return Math.max(minRows, maxBottom + 1);
}

/**
 * Places the active widget at its desired clamped rect and smoothly reflows any
 * colliding sibling widgets to the nearest non-overlapping grid positions.
 * Guarantees zero overlapping widgets across the entire canvas.
 */
export function applyLayoutWithPush(
  activeId: string,
  desired: GridRect,
  widgets: ReadonlyArray<CanvasWidget>
): CanvasWidget[] {
  const active = widgets.find((w) => w.id === activeId);
  if (!active) return [...widgets];

  const clampedActive = clampRectToGrid(desired, active.type);
  const updatedActive: CanvasWidget = {
    ...active,
    x: clampedActive.x,
    y: clampedActive.y,
    w: clampedActive.w,
    h: clampedActive.h,
  };

  const placed: CanvasWidget[] = [updatedActive];
  const others = widgets
    .filter((w) => w.id !== activeId)
    .sort((a, b) => a.y - b.y || a.x - b.x);

  for (const sibling of others) {
    const siblingRect: GridRect = {
      x: sibling.x,
      y: sibling.y,
      w: sibling.w,
      h: sibling.h,
    };
    if (!hasCollision(siblingRect, placed)) {
      placed.push(sibling);
    } else {
      const moved = resolveFreePosition(
        { x: sibling.x, y: Math.max(sibling.y, updatedActive.y + updatedActive.h), w: sibling.w, h: sibling.h },
        placed,
        sibling.type,
        sibling.id
      );
      placed.push({
        ...sibling,
        x: moved.x,
        y: moved.y,
        w: moved.w,
        h: moved.h,
      });
    }
  }

  // Preserve original array ordering for stable React rendering
  const byId = new Map(placed.map((w) => [w.id, w]));
  return widgets.map((w) => byId.get(w.id) ?? w);
}
