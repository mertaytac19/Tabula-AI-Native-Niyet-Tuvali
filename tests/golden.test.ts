import { describe, expect, it } from 'vitest';
import goldenSet from './golden.json';
import { runDeterministicLocalIntent } from '../src/engine/localIntentEngine';
import { parseAndValidateDecision } from '../src/engine/llmClient';
import { DETERMINISTIC_TEMPERATURE, buildSystemPrompt } from '../src/engine/promptTemplate';
import {
  IntentDecisionSchema,
  type CanvasWidget,
} from '../src/schemas/widgetSchema';
import {
  applyLayoutWithPush,
  findNextAvailableSlot,
  hasCollision,
  rectsOverlap,
  resolveFreePosition,
} from '../src/engine/gridEngine';

describe('Golden Set — Deterministik Niyet & Şema Doğrulaması (YZM301)', () => {
  it('enforces temperature = 0 in the prompt contract', () => {
    expect(DETERMINISTIC_TEMPERATURE).toBe(0);
    const prompt = buildSystemPrompt(goldenSet.referenceIsoDate);
    expect(prompt).toContain('decision, not generate');
    expect(prompt).toContain('ASLA HTML');
  });

  for (const tc of goldenSet.cases) {
    it(`${tc.id}: "${tc.intent}" -> type="${tc.expectedType}" ve şema geçerli`, () => {
      const decision = runDeterministicLocalIntent({
        intent: tc.intent,
        existingWidgets: [],
        referenceIsoDate: goldenSet.referenceIsoDate,
      });

      // Strict Zod schema validation
      const parsed = IntentDecisionSchema.safeParse(decision);
      expect(parsed.success).toBe(true);
      expect(decision.action).toBe(tc.expectedAction);

      if (decision.action !== 'create') {
        throw new Error('Expected create decision');
      }

      expect(decision.widget.type).toBe(tc.expectedType);

      // Verify specific semantic prop assertions
      const assert = tc.expectedPropAssertions as Record<string, unknown>;
      const props = decision.widget.props as Record<string, unknown>;

      if (typeof assert.targetStartsWith === 'string') {
        expect(String(props.target)).toContain(assert.targetStartsWith);
      }
      if (typeof assert.showProgress === 'boolean') {
        expect(props.showProgress).toBe(assert.showProgress);
      }
      if (typeof assert.minItems === 'number') {
        expect(Array.isArray(props.items)).toBe(true);
        expect((props.items as unknown[]).length).toBeGreaterThanOrEqual(assert.minItems);
      }
      if (typeof assert.city === 'string') {
        expect(props.city).toBe(assert.city);
      }
      if (typeof assert.unit === 'string') {
        expect(props.unit).toBe(assert.unit);
      }
      if (typeof assert.timezone === 'string') {
        expect(props.timezone).toBe(assert.timezone);
      }
      if (typeof assert.showAnalog === 'boolean') {
        expect(props.showAnalog).toBe(assert.showAnalog);
      }
      if (typeof assert.contentIncludes === 'string') {
        expect(String(props.content)).toContain(assert.contentIncludes);
      }
      if (typeof assert.minLinks === 'number') {
        expect((props.links as unknown[]).length).toBeGreaterThanOrEqual(assert.minLinks);
      }
      if (typeof assert.chartType === 'string') {
        expect(props.chartType).toBe(assert.chartType);
      }
      if (typeof assert.minDataPoints === 'number') {
        expect((props.data as unknown[]).length).toBeGreaterThanOrEqual(assert.minDataPoints);
      }
      if (typeof assert.focusMinutes === 'number') {
        expect(props.focusMinutes).toBe(assert.focusMinutes);
      }
      if (typeof assert.target === 'number') {
        expect(props.target).toBe(assert.target);
      }
      if (typeof assert.style === 'string') {
        expect(props.style).toBe(assert.style);
      }
      if (typeof assert.showForecast === 'boolean') {
        expect(props.showForecast).toBe(assert.showForecast);
      }
    });
  }

  it('produces byte-for-byte identical outputs across repeated runs (determinism)', () => {
    for (const tc of goldenSet.cases) {
      const run1 = JSON.stringify(
        runDeterministicLocalIntent({
          intent: tc.intent,
          existingWidgets: [],
          referenceIsoDate: goldenSet.referenceIsoDate,
        })
      );
      const run2 = JSON.stringify(
        runDeterministicLocalIntent({
          intent: tc.intent,
          existingWidgets: [],
          referenceIsoDate: goldenSet.referenceIsoDate,
        })
      );
      expect(run1).toBe(run2);
    }
  });
});

describe('Z6 — Mevcut Kutu İyileştirme (Refinement) & Silme Kararları', () => {
  const existingCountdown: CanvasWidget = {
    id: 'w_countdown_1',
    type: 'countdown',
    title: 'Final Sınavı',
    x: 0,
    y: 0,
    w: 4,
    h: 2,
    accent: 'terracotta',
    pinned: true,
    locked: false,
    version: 1,
    createdAt: '2026-12-23T10:00:00.000Z',
    updatedAt: '2026-12-23T10:00:00.000Z',
    props: {
      target: '2027-01-15T09:00:00+03:00',
      subtitle: 'Sınav gününe geri sayım',
      showProgress: false,
      showSeconds: true,
    },
  };

  it('adds progress bar to existing countdown via natural language', () => {
    const decision = runDeterministicLocalIntent({
      intent: 'geri sayıma ilerleme çubuğu ekle',
      existingWidgets: [existingCountdown],
      referenceIsoDate: goldenSet.referenceIsoDate,
    });
    expect(decision.action).toBe('update');
    if (decision.action !== 'update' || decision.widget.type !== 'countdown') {
      throw new Error('Expected countdown update');
    }
    expect(decision.targetWidgetId).toBe('w_countdown_1');
    expect(decision.widget.props.showProgress).toBe(true);
    expect(decision.widget.props.target).toBe('2027-01-15T09:00:00+03:00');
  });

  it('changes accent color and size when focused widget is refined', () => {
    const decision = runDeterministicLocalIntent({
      intent: 'rengini yeşil yap ve büyüt',
      existingWidgets: [existingCountdown],
      focusedWidgetId: 'w_countdown_1',
      referenceIsoDate: goldenSet.referenceIsoDate,
    });
    expect(decision.action).toBe('update');
    if (decision.action !== 'update') throw new Error('Expected update');
    expect(decision.widget.accent).toBe('emerald');
    expect(decision.widget.w).toBeGreaterThan(existingCountdown.w);
  });

  it('produces explicit delete decision when asked to remove a widget', () => {
    const decision = runDeterministicLocalIntent({
      intent: 'geri sayım kutusunu sil',
      existingWidgets: [existingCountdown],
      referenceIsoDate: goldenSet.referenceIsoDate,
    });
    expect(decision.action).toBe('delete');
    if (decision.action !== 'delete') throw new Error('Expected delete');
    expect(decision.targetWidgetId).toBe('w_countdown_1');
  });
});

describe('Z9 — Güvenlik & Bozuk Çıktı Reddi (XSS & Schema Guards)', () => {
  it('rejects malformed JSON cleanly without throwing', () => {
    const res = parseAndValidateDecision('{ "action": "create", "widget": ');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('JSON');
    }
  });

  it('rejects unknown widget types outside the vetted catalog', () => {
    const res = parseAndValidateDecision(
      JSON.stringify({
        action: 'create',
        summary: 'Custom HTML',
        widget: {
          type: 'raw_html',
          title: 'Hack',
          w: 4,
          h: 2,
          accent: 'terracotta',
          props: { html: '<div>bad</div>' },
        },
      })
    );
    expect(res.ok).toBe(false);
  });

  it('rejects javascript: XSS URLs inside link widgets', () => {
    const res = parseAndValidateDecision(
      JSON.stringify({
        action: 'create',
        summary: 'XSS link',
        widget: {
          type: 'link',
          title: 'Zararlı Link',
          w: 4,
          h: 3,
          accent: 'amber',
          props: {
            links: [{ id: '1', label: 'Click', url: 'javascript:alert(1)' }],
          },
        },
      })
    );
    expect(res.ok).toBe(false);
  });

  it('rejects <script> payloads in text fields', () => {
    const res = parseAndValidateDecision(
      JSON.stringify({
        action: 'create',
        summary: 'XSS note',
        widget: {
          type: 'note',
          title: 'Not',
          w: 4,
          h: 2,
          accent: 'amber',
          props: {
            content: '<script>document.cookie</script>',
            style: 'paper',
            tags: [],
          },
        },
      })
    );
    expect(res.ok).toBe(false);
  });

  it('strips markdown code fences before validating valid LLM JSON', () => {
    const wrapped = `\`\`\`json
{
  "action": "create",
  "summary": "Hava durumu hazırlandı",
  "widget": {
    "type": "weather",
    "title": "Ankara Hava Durumu",
    "w": 4,
    "h": 2,
    "accent": "indigo",
    "props": { "city": "Ankara", "unit": "C", "showForecast": false }
  }
}
\`\`\``;
    const res = parseAndValidateDecision(wrapped);
    expect(res.ok).toBe(true);
  });
});

describe('Z5 — 12 Sütunlu Uzamsal Grid Motoru (Çakışma & Yerleşim)', () => {
  it('places consecutive widgets without overlapping', () => {
    const placed: Array<{ id: string; x: number; y: number; w: number; h: number }> = [];
    for (let i = 0; i < 6; i++) {
      const slot = findNextAvailableSlot(4, 2, placed);
      const rect = { id: `w_${i}`, x: slot.x, y: slot.y, w: 4, h: 2 };
      expect(hasCollision(rect, placed)).toBe(false);
      placed.push(rect);
    }
    expect(placed[0]).toMatchObject({ x: 0, y: 0 });
    expect(placed[1]).toMatchObject({ x: 4, y: 0 });
    expect(placed[2]).toMatchObject({ x: 8, y: 0 });
    expect(placed[3]).toMatchObject({ x: 0, y: 2 });
  });

  it('resolves drag collision to nearest free slot while respecting widget constraints', () => {
    const existing = [
      { id: 'a', x: 0, y: 0, w: 4, h: 2 },
      { id: 'b', x: 4, y: 0, w: 4, h: 2 },
    ];
    const resolved = resolveFreePosition({ x: 0, y: 0, w: 4, h: 2 }, existing, 'countdown', 'b');
    expect(hasCollision(resolved, existing, 'b')).toBe(false);
  });

  it('pushes colliding siblings cleanly on resize so zero widgets ever overlap', () => {
    const mk = (id: string, x: number, y: number, w: number, h: number): CanvasWidget => ({
      id,
      type: 'note',
      title: id,
      x,
      y,
      w,
      h,
      accent: 'amber',
      pinned: true,
      locked: false,
      version: 1,
      createdAt: '2026-12-23T10:00:00.000Z',
      updatedAt: '2026-12-23T10:00:00.000Z',
      props: { content: id, style: 'paper', tags: [] },
    });
    const layout = [mk('a', 0, 0, 4, 2), mk('b', 4, 0, 4, 3), mk('c', 0, 2, 4, 3)];
    const next = applyLayoutWithPush('a', { x: 0, y: 0, w: 6, h: 3 }, layout);
    const updatedA = next.find((w) => w.id === 'a')!;
    expect(updatedA).toMatchObject({ x: 0, y: 0, w: 6, h: 3 });

    for (let i = 0; i < next.length; i++) {
      for (let j = i + 1; j < next.length; j++) {
        expect(rectsOverlap(next[i], next[j])).toBe(false);
      }
    }
  });
});
