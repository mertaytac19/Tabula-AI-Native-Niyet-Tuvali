import { z } from 'zod';

export const WIDGET_TYPES = [
  'countdown',
  'todo',
  'weather',
  'clock',
  'note',
  'link',
  'chart',
  'pomodoro',
  'habit',
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number];

export const WIDGET_ACCENTS = [
  'terracotta',
  'indigo',
  'emerald',
  'amber',
  'rose',
  'slate',
] as const;

export type WidgetAccent = (typeof WIDGET_ACCENTS)[number];

export const WIDGET_CONSTRAINTS: Record<
  WidgetType,
  { minW: number; minH: number; maxW: number; maxH: number; defaultW: number; defaultH: number; labelTr: string }
> = {
  countdown: { minW: 3, minH: 2, maxW: 8, maxH: 5, defaultW: 4, defaultH: 2, labelTr: 'Geri Sayım' },
  todo: { minW: 3, minH: 2, maxW: 8, maxH: 7, defaultW: 4, defaultH: 3, labelTr: 'Yapılacaklar' },
  weather: { minW: 3, minH: 2, maxW: 8, maxH: 5, defaultW: 4, defaultH: 2, labelTr: 'Hava Durumu' },
  clock: { minW: 2, minH: 2, maxW: 6, maxH: 5, defaultW: 3, defaultH: 2, labelTr: 'Dünya Saati' },
  note: { minW: 2, minH: 2, maxW: 8, maxH: 6, defaultW: 4, defaultH: 3, labelTr: 'Not Kartı' },
  link: { minW: 3, minH: 2, maxW: 8, maxH: 6, defaultW: 4, defaultH: 3, labelTr: 'Bağlantılar' },
  chart: { minW: 4, minH: 3, maxW: 12, maxH: 6, defaultW: 6, defaultH: 3, labelTr: 'Veri Grafiği' },
  pomodoro: { minW: 3, minH: 2, maxW: 6, maxH: 5, defaultW: 3, defaultH: 3, labelTr: 'Pomodoro' },
  habit: { minW: 3, minH: 2, maxW: 6, maxH: 4, defaultW: 3, defaultH: 2, labelTr: 'Alışkanlık' },
};

const DANGEROUS_HTML_PATTERN = /<\s*script|javascript:|onerror\s*=|onload\s*=/i;

export const SafeTextSchema = (maxLen = 400) =>
  z
    .string()
    .trim()
    .max(maxLen, `Metin en fazla ${maxLen} karakter olabilir.`)
    .refine((val) => !DANGEROUS_HTML_PATTERN.test(val), {
      message: 'Güvenlik kuralı: HTML/script enjeksiyonu içeren metin reddedildi.',
    });

export const SafeTitleSchema = SafeTextSchema(80).refine((v) => v.length >= 1, {
  message: 'Başlık boş olamaz.',
});

export const SafeHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Yalnızca geçerli http:// veya https:// bağlantıları kabul edilir.' }
  );

export const ValidIsoDateSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Geçerli bir ISO tarih/saat değeri gerekli.',
  });

export const ValidTimezoneSchema = z
  .string()
  .trim()
  .refine(
    (tz) => {
      try {
        Intl.DateTimeFormat('tr-TR', { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Geçersiz IANA zaman dilimi.' }
  );

export const AccentSchema = z.enum(WIDGET_ACCENTS).default('terracotta');

const BaseDimensionsSchema = {
  title: SafeTitleSchema,
  w: z.number().int().min(2).max(12),
  h: z.number().int().min(2).max(8),
  accent: AccentSchema,
};

export const CountdownPropsSchema = z.object({
  target: ValidIsoDateSchema,
  startedAt: ValidIsoDateSchema.optional(),
  subtitle: SafeTextSchema(120).optional(),
  showProgress: z.boolean().default(false),
  showSeconds: z.boolean().default(true),
});

export const TodoItemSchema = z.object({
  id: z.string().min(1).max(64),
  text: SafeTextSchema(160).refine((v) => v.length >= 1, 'Görev metni boş olamaz.'),
  done: z.boolean().default(false),
});

export const TodoPropsSchema = z.object({
  items: z.array(TodoItemSchema).max(30),
});

export const WeatherPropsSchema = z.object({
  city: SafeTextSchema(60).refine((v) => v.length >= 2, 'Şehir adı gerekli.'),
  unit: z.enum(['C', 'F']).default('C'),
  showForecast: z.boolean().default(false),
});

export const ClockPropsSchema = z.object({
  timezone: ValidTimezoneSchema,
  cityLabel: SafeTextSchema(60).refine((v) => v.length >= 1),
  format: z.enum(['24h', '12h']).default('24h'),
  showSeconds: z.boolean().default(true),
  showAnalog: z.boolean().default(false),
  showDate: z.boolean().default(true),
});

export const NotePropsSchema = z.object({
  content: SafeTextSchema(2000),
  style: z.enum(['paper', 'tinted', 'quote']).default('paper'),
  tags: z.array(SafeTextSchema(24)).max(6).default([]),
});

export const LinkItemSchema = z.object({
  id: z.string().min(1).max(64),
  label: SafeTextSchema(60).refine((v) => v.length >= 1),
  url: SafeHttpUrlSchema,
  description: SafeTextSchema(120).optional(),
});

export const LinkPropsSchema = z.object({
  links: z.array(LinkItemSchema).min(1).max(12),
});

export const ChartDatumSchema = z.object({
  label: SafeTextSchema(24).refine((v) => v.length >= 1),
  value: z.number().finite(),
});

export const ChartPropsSchema = z.object({
  chartType: z.enum(['bar', 'line', 'area']).default('bar'),
  unit: SafeTextSchema(20).default(''),
  data: z.array(ChartDatumSchema).min(2).max(16),
});

export const PomodoroPropsSchema = z.object({
  focusMinutes: z.number().int().min(1).max(120).default(25),
  breakMinutes: z.number().int().min(1).max(60).default(5),
  sessionsCompleted: z.number().int().min(0).max(99).default(0),
  goalSessions: z.number().int().min(1).max(12).default(4),
});

export const HabitPropsSchema = z.object({
  unit: SafeTextSchema(30).default('adet'),
  current: z.number().min(0).max(10000).default(0),
  target: z.number().positive().max(10000).default(8),
  step: z.number().positive().max(500).default(1),
  streakDays: z.number().int().min(0).max(3650).default(1),
});

export const WidgetDraftSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('countdown'), ...BaseDimensionsSchema, props: CountdownPropsSchema }),
  z.object({ type: z.literal('todo'), ...BaseDimensionsSchema, props: TodoPropsSchema }),
  z.object({ type: z.literal('weather'), ...BaseDimensionsSchema, props: WeatherPropsSchema }),
  z.object({ type: z.literal('clock'), ...BaseDimensionsSchema, props: ClockPropsSchema }),
  z.object({ type: z.literal('note'), ...BaseDimensionsSchema, props: NotePropsSchema }),
  z.object({ type: z.literal('link'), ...BaseDimensionsSchema, props: LinkPropsSchema }),
  z.object({ type: z.literal('chart'), ...BaseDimensionsSchema, props: ChartPropsSchema }),
  z.object({ type: z.literal('pomodoro'), ...BaseDimensionsSchema, props: PomodoroPropsSchema }),
  z.object({ type: z.literal('habit'), ...BaseDimensionsSchema, props: HabitPropsSchema }),
]);

export type WidgetDraft = z.infer<typeof WidgetDraftSchema>;

export const IntentDecisionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    summary: SafeTextSchema(200),
    placementHint: z.enum(['auto', 'top-left', 'top-right', 'center', 'bottom']).optional(),
    widget: WidgetDraftSchema,
  }),
  z.object({
    action: z.literal('update'),
    targetWidgetId: z.string().min(1).max(64),
    summary: SafeTextSchema(200),
    widget: WidgetDraftSchema,
  }),
  z.object({
    action: z.literal('delete'),
    targetWidgetId: z.string().min(1).max(64),
    summary: SafeTextSchema(200),
  }),
]);

export type IntentDecision = z.infer<typeof IntentDecisionSchema>;

export type CanvasWidget = WidgetDraft & {
  id: string;
  x: number;
  y: number;
  pinned: boolean;
  locked: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export const CanvasWidgetSchema = z.intersection(
  WidgetDraftSchema,
  z.object({
    id: z.string().min(1).max(64),
    x: z.number().int().min(0).max(11),
    y: z.number().int().min(0).max(80),
    pinned: z.boolean(),
    locked: z.boolean().default(false),
    version: z.number().int().min(1).default(1),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
);

export const CanvasExportSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  widgets: z.array(CanvasWidgetSchema).max(60),
});

export function clampWidgetDimensions<T extends { type: WidgetType; w: number; h: number }>(
  widget: T
): T {
  const c = WIDGET_CONSTRAINTS[widget.type];
  return {
    ...widget,
    w: Math.max(c.minW, Math.min(c.maxW, Math.round(widget.w))),
    h: Math.max(c.minH, Math.min(c.maxH, Math.round(widget.h))),
  };
}

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return 'Çıktı beklenen widget şemasına uymuyor.';
  const path = first.path.length > 0 ? `${first.path.join('.')}: ` : '';
  return `Şema doğrulama hatası (${path}${first.message})`;
}
