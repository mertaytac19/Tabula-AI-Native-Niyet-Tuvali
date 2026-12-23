import {
  clampWidgetDimensions,
  type CanvasWidget,
  type IntentDecision,
  type WidgetAccent,
  type WidgetDraft,
  type WidgetType,
} from '../schemas/widgetSchema';

const TURKISH_MONTHS: Record<string, number> = {
  ocak: 0,
  subat: 1,
  mart: 2,
  nisan: 3,
  mayis: 4,
  haziran: 5,
  temmuz: 6,
  agustos: 7,
  eylul: 8,
  ekim: 9,
  kasim: 10,
  aralik: 11,
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const CITY_TIMEZONES: Array<{ aliases: string[]; cityLabel: string; timezone: string }> = [
  { aliases: ['istanbul'], cityLabel: 'İstanbul', timezone: 'Europe/Istanbul' },
  { aliases: ['ankara'], cityLabel: 'Ankara', timezone: 'Europe/Istanbul' },
  { aliases: ['izmir'], cityLabel: 'İzmir', timezone: 'Europe/Istanbul' },
  { aliases: ['tokyo', 'japonya'], cityLabel: 'Tokyo', timezone: 'Asia/Tokyo' },
  { aliases: ['new york', 'nyc', 'amerika'], cityLabel: 'New York', timezone: 'America/New_York' },
  { aliases: ['san francisco', 'sf', 'kaliforniya', 'silikon'], cityLabel: 'San Francisco', timezone: 'America/Los_Angeles' },
  { aliases: ['londra', 'london', 'ingiltere'], cityLabel: 'Londra', timezone: 'Europe/London' },
  { aliases: ['dublin', 'irlanda'], cityLabel: 'Dublin', timezone: 'Europe/Dublin' },
  { aliases: ['berlin', 'almanya'], cityLabel: 'Berlin', timezone: 'Europe/Berlin' },
  { aliases: ['paris', 'fransa'], cityLabel: 'Paris', timezone: 'Europe/Paris' },
  { aliases: ['amsterdam', 'hollanda'], cityLabel: 'Amsterdam', timezone: 'Europe/Amsterdam' },
  { aliases: ['seul', 'seoul', 'kore'], cityLabel: 'Seul', timezone: 'Asia/Seoul' },
  { aliases: ['dubai'], cityLabel: 'Dubai', timezone: 'Asia/Dubai' },
  { aliases: ['sidney', 'sydney'], cityLabel: 'Sidney', timezone: 'Australia/Sydney' },
];

const KNOWN_WEATHER_CITIES: Array<{ ascii: string; display: string }> = [
  { ascii: 'istanbul', display: 'İstanbul' },
  { ascii: 'ankara', display: 'Ankara' },
  { ascii: 'izmir', display: 'İzmir' },
  { ascii: 'bursa', display: 'Bursa' },
  { ascii: 'antalya', display: 'Antalya' },
  { ascii: 'adana', display: 'Adana' },
  { ascii: 'eskisehir', display: 'Eskişehir' },
  { ascii: 'trabzon', display: 'Trabzon' },
  { ascii: 'konya', display: 'Konya' },
  { ascii: 'gaziantep', display: 'Gaziantep' },
  { ascii: 'samsun', display: 'Samsun' },
  { ascii: 'kayseri', display: 'Kayseri' },
  { ascii: 'mugla', display: 'Muğla' },
  { ascii: 'bodrum', display: 'Bodrum' },
  { ascii: 'londra', display: 'London' },
  { ascii: 'london', display: 'London' },
  { ascii: 'dublin', display: 'Dublin' },
  { ascii: 'tokyo', display: 'Tokyo' },
  { ascii: 'berlin', display: 'Berlin' },
  { ascii: 'paris', display: 'Paris' },
  { ascii: 'new york', display: 'New York' },
  { ascii: 'san francisco', display: 'San Francisco' },
  { ascii: 'amsterdam', display: 'Amsterdam' },
];

export function foldTurkish(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/\s+/g, ' ')
    .trim();
}

function deterministicId(prefix: string, seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${prefix}_${(h >>> 0).toString(36)}`;
}

function detectAccent(folded: string, fallback: WidgetAccent): WidgetAccent {
  if (/(yesil|zumrut|emerald|green)/.test(folded)) return 'emerald';
  if (/(mavi|indigo|lacivert|blue)/.test(folded)) return 'indigo';
  if (/(sari|kehribar|altin|amber|yellow)/.test(folded)) return 'amber';
  if (/(kirmizi|pembe|gul|rose|red|pink)/.test(folded)) return 'rose';
  if (/(gri|siyah|koyu|slate|minimal)/.test(folded)) return 'slate';
  if (/(turuncu|terakota|orange|terracotta)/.test(folded)) return 'terracotta';
  return fallback;
}

function detectPlacement(
  folded: string
): 'auto' | 'top-left' | 'top-right' | 'center' | 'bottom' {
  if (/(sag ust|sag tarafa|top right)/.test(folded)) return 'top-right';
  if (/(sol ust|top left)/.test(folded)) return 'top-left';
  if (/(orta|ortaya|center)/.test(folded)) return 'center';
  if (/(alta|en alt|bottom)/.test(folded)) return 'bottom';
  return 'auto';
}

function applySizeCues(
  folded: string,
  base: { w: number; h: number }
): { w: number; h: number } {
  let { w, h } = base;
  if (/(cok buyuk|tam genislik|full width)/.test(folded)) {
    w = Math.min(12, w + 4);
    h = Math.min(6, h + 1);
  } else if (/(genis|wide)/.test(folded)) {
    w = Math.min(12, w + 2);
  } else if (/(buyut|daha buyuk|larger|bigger)/.test(folded)) {
    w = Math.min(12, w + 2);
    h = Math.min(6, h + 1);
  } else if (/(kucult|kompakt|daralt|smaller|compact)/.test(folded)) {
    w = Math.max(2, w - 1);
    h = Math.max(2, h - 1);
  } else if (/(uzun|dikey|tall)/.test(folded)) {
    h = Math.min(6, h + 1);
  }
  return { w, h };
}

function extractTargetDate(raw: string, folded: string, refDate: Date): string {
  // 1. Explicit ISO date: 2027-01-15 or 2027-01-15T09:00
  const isoMatch = raw.match(/(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}:\d{2}))?/);
  if (isoMatch) {
    const time = isoMatch[2] ?? '09:00';
    return `${isoMatch[1]}T${time}:00+03:00`;
  }

  // 2. DD.MM.YYYY or DD/MM/YYYY
  const dmyMatch = raw.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s+(\d{1,2}:\d{2}))?/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    const time = dmyMatch[4] ? dmyMatch[4].padStart(5, '0') : '09:00';
    return `${year}-${month}-${day}T${time}:00+03:00`;
  }

  // 3. Turkish/English named month: "15 Ocak 2027 09:00" or "24 Aralık 23:59"
  const monthNames = Object.keys(TURKISH_MONTHS).join('|');
  const namedRegex = new RegExp(
    `(\\d{1,2})\\s+(${monthNames})(?:\\s+(\\d{4}))?(?:\\s+(?:saat\\s+)?(\\d{1,2}[:.]\\d{2}))?`,
    'i'
  );
  const namedMatch = folded.match(namedRegex);
  if (namedMatch) {
    const day = parseInt(namedMatch[1], 10);
    const monthIdx = TURKISH_MONTHS[namedMatch[2].toLowerCase()];
    let year = namedMatch[3] ? parseInt(namedMatch[3], 10) : refDate.getUTCFullYear();
    const timeParts = namedMatch[4]
      ? namedMatch[4].replace('.', ':').split(':').map((n) => parseInt(n, 10))
      : [9, 0];

    const candidate = new Date(Date.UTC(year, monthIdx, day, timeParts[0] - 3, timeParts[1], 0));
    if (!namedMatch[3] && candidate.getTime() <= refDate.getTime()) {
      year += 1;
    }
    const mm = String(monthIdx + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const hh = String(timeParts[0]).padStart(2, '0');
    const min = String(timeParts[1]).padStart(2, '0');
    return `${year}-${mm}-${dd}T${hh}:${min}:00+03:00`;
  }

  // 4. Relative duration: "10 gün sonra", "2 hafta", "3 saat sonra"
  const relDays = folded.match(/(\d+)\s*(gun|days?)/);
  if (relDays) {
    const d = new Date(refDate.getTime() + parseInt(relDays[1], 10) * 86_400_000);
    return d.toISOString();
  }
  const relWeeks = folded.match(/(\d+)\s*(hafta|weeks?)/);
  if (relWeeks) {
    const d = new Date(refDate.getTime() + parseInt(relWeeks[1], 10) * 7 * 86_400_000);
    return d.toISOString();
  }
  const relHours = folded.match(/(\d+)\s*(saat|hours?)/);
  if (relHours) {
    const d = new Date(refDate.getTime() + parseInt(relHours[1], 10) * 3_600_000);
    return d.toISOString();
  }

  // Default: 21 days ahead at 09:00 (+03:00)
  const fallback = new Date(refDate.getTime() + 21 * 86_400_000);
  const y = fallback.getUTCFullYear();
  const m = String(fallback.getUTCMonth() + 1).padStart(2, '0');
  const d = String(fallback.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}T09:00:00+03:00`;
}

function extractCityForWeather(raw: string, folded: string): string {
  for (const city of KNOWN_WEATHER_CITIES) {
    if (folded.includes(city.ascii)) {
      return city.display;
    }
  }
  const match = raw.match(/([A-ZÇĞİÖŞÜa-zçğıöşü]{3,24})\s+(?:hava|sicaklik|sıcaklık|weather)/i);
  if (match) {
    const candidate = match[1].trim();
    const stop = ['bugun', 'bugün', 'yarin', 'yarın', 'haftalik', 'haftalık', 'guncel', 'güncel', 'icin', 'için'];
    if (!stop.includes(foldTurkish(candidate))) {
      return candidate.charAt(0).toLocaleUpperCase('tr-TR') + candidate.slice(1);
    }
  }
  return 'İstanbul';
}

function extractTodoItems(raw: string, folded: string): Array<{ id: string; text: string; done: boolean }> {
  // Check after ":" or "-"
  const colonIdx = raw.indexOf(':');
  let segment = '';
  if (colonIdx !== -1 && colonIdx < raw.length - 2) {
    segment = raw.slice(colonIdx + 1).trim();
  } else {
    const listMatch = raw.match(/(?:icin|için|listesi|yapilacaklar|yapılacaklar|gorevler|görevler)\s+(.+)/i);
    if (listMatch) {
      const candidate = listMatch[1].trim();
      if (candidate.includes(',') || candidate.includes(';')) {
        segment = candidate;
      }
    }
  }

  if (segment) {
    const parts = segment
      .split(/[,;\n]|\s+ve\s+/i)
      .map((s) => s.replace(/^[-•*]\s*/, '').trim())
      .filter((s) => s.length >= 2 && !/^(ekle|koy|olustur|oluştur|yap)$/i.test(foldTurkish(s)));

    if (parts.length > 0) {
      return parts.slice(0, 12).map((text, idx) => ({
        id: deterministicId('todo', `${idx}:${text}`),
        text: text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1),
        done: false,
      }));
    }
  }

  if (/(alisveris|market|shopping)/.test(folded)) {
    return [
      { id: 'todo_shop_1', text: 'Süt ve kahve çekirdeği', done: false },
      { id: 'todo_shop_2', text: 'Taze meyve ve sebze', done: false },
      { id: 'todo_shop_3', text: 'Tam buğday ekmeği', done: false },
    ];
  }
  if (/(sinav|ders|odev|proje|study|exam)/.test(folded)) {
    return [
      { id: 'todo_study_1', text: 'Ders notlarını özetle', done: false },
      { id: 'todo_study_2', text: 'Test senaryolarını doğrula', done: false },
      { id: 'todo_study_3', text: 'README ve demo kaydını tamamla', done: false },
    ];
  }

  return [
    { id: 'todo_def_1', text: 'Günün en öncelikli hedefini belirle', done: false },
    { id: 'todo_def_2', text: 'Odaklanma bloğunu başlat', done: false },
    { id: 'todo_def_3', text: 'Akşam kısa değerlendirme yap', done: false },
  ];
}

function extractChartData(raw: string, folded: string): {
  chartType: 'bar' | 'line' | 'area';
  unit: string;
  data: Array<{ label: string; value: number }>;
  title: string;
} {
  const chartType: 'bar' | 'line' | 'area' = /(cizgi|line|trend)/.test(folded)
    ? 'line'
    : /(alan|area)/.test(folded)
      ? 'area'
      : 'bar';

  let unit = '';
  if (/(saat|hour)/.test(folded)) unit = 'saat';
  else if (/(tl|lira|harcama|butce|maliyet)/.test(folded)) unit = '₺';
  else if (/(dolar|\$|usd)/.test(folded)) unit = '$';
  else if (/(km|mesafe|kosu)/.test(folded)) unit = 'km';
  else if (/(puan|not|skor)/.test(folded)) unit = 'puan';
  else if (/(%|yuzde)/.test(folded)) unit = '%';

  // Extract "Label Value" or "Label: Value" pairs e.g. "Pzt 3, Sal 5, Çar 4"
  const pairRegex = /([A-Za-zÇĞİÖŞÜçğıöşü0-9]{2,14})\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)/g;
  const extracted: Array<{ label: string; value: number }> = [];
  const afterColon = raw.includes(':') ? raw.slice(raw.indexOf(':') + 1) : raw;
  let m: RegExpExecArray | null;
  while ((m = pairRegex.exec(afterColon)) !== null) {
    const label = m[1].trim();
    const val = parseFloat(m[2].replace(',', '.'));
    if (!Number.isNaN(val) && !/^\d+$/.test(label)) {
      extracted.push({ label, value: val });
    }
  }

  if (extracted.length >= 2) {
    const rawTitle = raw.includes(':') ? raw.slice(0, raw.indexOf(':')).trim() : '';
    return {
      chartType,
      unit,
      data: extracted.slice(0, 12),
      title: rawTitle.length >= 3 && rawTitle.length <= 50 ? rawTitle : 'Veri Grafiği',
    };
  }

  if (/(harcama|butce|gelir|expense|budget)/.test(folded)) {
    return {
      chartType,
      unit: unit || '₺',
      title: 'Aylık Bütçe Özeti',
      data: [
        { label: 'Eyl', value: 4200 },
        { label: 'Eki', value: 3850 },
        { label: 'Kas', value: 4600 },
        { label: 'Ara', value: 3950 },
      ],
    };
  }

  return {
    chartType,
    unit: unit || 'saat',
    title: /(calisma|ders|study)/.test(folded) ? 'Haftalık Çalışma Saatleri' : 'Haftalık İlerleme',
    data: [
      { label: 'Pzt', value: 3.5 },
      { label: 'Sal', value: 5 },
      { label: 'Çar', value: 4 },
      { label: 'Per', value: 6 },
      { label: 'Cum', value: 4.5 },
    ],
  };
}

function extractLinks(raw: string, folded: string): {
  title: string;
  links: Array<{ id: string; label: string; url: string; description?: string }>;
} {
  const urlMatches = raw.match(/https?:\/\/[^\s,;]+/gi) ?? [];
  if (urlMatches.length > 0) {
    return {
      title: 'Hızlı Bağlantılar',
      links: urlMatches.slice(0, 8).map((url, idx) => {
        let host = 'Bağlantı';
        try {
          host = new URL(url).hostname.replace(/^www\./, '');
        } catch {
          host = `Bağlantı ${idx + 1}`;
        }
        return {
          id: deterministicId('lnk', `${idx}:${url}`),
          label: host,
          url,
          description: url.length > 42 ? `${url.slice(0, 42)}…` : url,
        };
      }),
    };
  }

  if (/(fde|is|kariyer|basvuru|ilan|job|career)/.test(folded)) {
    return {
      title: 'FDE Kariyer Bağlantıları',
      links: [
        {
          id: 'lnk_indeed_fde',
          label: 'Indeed TR — Forward Deployed',
          url: 'https://tr.indeed.com/q-forward-deployed-is-ilanlari.html',
          description: 'Türkiye AI FDE iş ilanları',
        },
        {
          id: 'lnk_linkedin_fde',
          label: 'LinkedIn Jobs',
          url: 'https://www.linkedin.com/jobs/search/?keywords=Forward%20Deployed%20Engineer',
          description: 'Global & remote FDE rolleri',
        },
        {
          id: 'lnk_github',
          label: 'GitHub Portföyüm',
          url: 'https://github.com',
          description: 'Açık kaynak proje vitrini',
        },
      ],
    };
  }

  return {
    title: /(ders|kaynak|arastirma|study)/.test(folded) ? 'Ders & Araştırma Bağlantıları' : 'Hızlı Bağlantılar',
    links: [
      {
        id: 'lnk_gh',
        label: 'GitHub',
        url: 'https://github.com',
        description: 'Kod depoları ve sürüm takibi',
      },
      {
        id: 'lnk_mdn',
        label: 'MDN Web Docs',
        url: 'https://developer.mozilla.org',
        description: 'Web standartları ve API rehberi',
      },
      {
        id: 'lnk_scholar',
        label: 'Google Scholar',
        url: 'https://scholar.google.com',
        description: 'Akademik makaleler',
      },
    ],
  };
}

function detectTargetWidget(
  folded: string,
  widgets: ReadonlyArray<CanvasWidget>,
  focusedWidgetId?: string | null
): CanvasWidget | null {
  if (focusedWidgetId) {
    const exact = widgets.find((w) => w.id === focusedWidgetId);
    if (exact) return exact;
  }
  if (widgets.length === 0) return null;

  const isUpdateOrDeleteVerb =
    /(ekle|guncelle|degistir|yap|kaldir|sil|buyut|kucult|genislet|daralt|iyilestir|duzenle|gizle|goster|cevir|donustur|renk|rengi|tema|ilerleme cubugu|progress|analog|tahmin|forecast|basligi|baslik|remove|delete|update|resize|make it|add to|change)/.test(
      folded
    );

  // Explicit reference to an existing widget by title or Turkish type keyword
  const typeKeywordMap: Array<{ type: WidgetType; pattern: RegExp }> = [
    { type: 'countdown', pattern: /(geri sayim|sayac|countdown|final|sinav)/ },
    { type: 'todo', pattern: /(yapilacak|gorev|liste|todo|task)/ },
    { type: 'weather', pattern: /(hava durum|hava|weather|sicaklik)/ },
    { type: 'clock', pattern: /(saat|clock|zaman dilimi)/ },
    { type: 'note', pattern: /(not|note|alinti|yapis)/ },
    { type: 'link', pattern: /(link|baglanti|bookmark|yer imi)/ },
    { type: 'chart', pattern: /(grafi[kg]|chart|istatistik)/ },
    { type: 'pomodoro', pattern: /(pomodoro|odak|timer)/ },
    { type: 'habit', pattern: /(aliskanli[kg]|su taki[pb]|habit|sayac|hedef)/ },
  ];

  // If user clearly asks to create a brand new widget, do NOT hijack an existing one unless focusedWidgetId is set
  const explicitCreateCue = /(yeni |olustur|koy$|ekle$|getir$|ac$|create |new )/.test(folded);
  const referencesExistingModifier =
    /(geri sayima|sayaca|yapilacaklara|listeye|hava durumunu|hava durumuna|saati|saate|notu|nota|grafigi|grafige|linklere|pomodoroyu|aliskanligi|mevcut|bu kutu|kutuyu|sil|kaldir|buyut|kucult|degistir|iyilestir|rengini|basligini|ilerleme cubugu ekle|tahmin ekle|analog yap|cizgi grafik yap|madde ekle)/.test(
      folded
    );

  if (!isUpdateOrDeleteVerb) return null;
  if (explicitCreateCue && !referencesExistingModifier) return null;

  // 1. Match by existing widget title substring
  for (const w of widgets) {
    const foldedTitle = foldTurkish(w.title);
    if (foldedTitle.length >= 4 && folded.includes(foldedTitle)) {
      return w;
    }
  }

  // 2. Match by existing widget type referenced in the refinement sentence
  if (referencesExistingModifier) {
    for (const entry of typeKeywordMap) {
      if (entry.pattern.test(folded)) {
        const match = [...widgets].reverse().find((w) => w.type === entry.type);
        if (match) return match;
      }
    }
  }

  return null;
}

function buildRefinementDecision(
  raw: string,
  folded: string,
  target: CanvasWidget,
  refDate: Date
): IntentDecision {
  // Check explicit delete intent
  if (
    /(kutuyu sil|bunu sil|kaldir|sil$|delete this|remove widget)/.test(folded) &&
    !/(madde|gorev|etiket|saniye)/.test(folded)
  ) {
    return {
      action: 'delete',
      targetWidgetId: target.id,
      summary: `"${target.title}" kutusunun tuvalden kaldırılması önerildi.`,
    };
  }

  const nextAccent = detectAccent(folded, target.accent);
  const nextDims = applySizeCues(folded, { w: target.w, h: target.h });
  let nextTitle = target.title;

  // Check explicit title rename: "başlığı X yap" / "başlığını X yap"
  const titleRename = raw.match(/(?:başlığı|başlığını|basligi|basligini|title)\s*["“]?([^"”\n]{2,50}?)["”]?\s*(?:yap|olsun|olarak|$)/i);
  if (titleRename && titleRename[1]) {
    nextTitle = titleRename[1].trim();
  }

  const changes: string[] = [];
  if (nextAccent !== target.accent) changes.push(`tema rengi ${nextAccent}`);
  if (nextDims.w !== target.w || nextDims.h !== target.h) {
    changes.push(`boyut ${nextDims.w}×${nextDims.h}`);
  }
  if (nextTitle !== target.title) changes.push(`başlık "${nextTitle}"`);

  let updatedWidget: WidgetDraft;

  switch (target.type) {
    case 'countdown': {
      const props = { ...target.props };
      if (/(ilerleme|progress|cubuk|bar|yuzde)/.test(folded)) {
        props.showProgress = !/(gizle|kaldir|kapat|hide|remove)/.test(folded);
        props.startedAt = props.startedAt ?? new Date(refDate.getTime() - 10 * 86_400_000).toISOString();
        changes.push(props.showProgress ? 'ilerleme çubuğu eklendi' : 'ilerleme çubuğu gizlendi');
      }
      if (/(saniye|seconds)/.test(folded)) {
        props.showSeconds = !/(gizle|kaldir|kapat|hide)/.test(folded);
        changes.push(props.showSeconds ? 'saniye gösterimi açıldı' : 'saniye gizlendi');
      }
      if (/\d{4}-\d{2}-\d{2}|\d{1,2}\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)|\d+\s+gun/.test(folded)) {
        props.target = extractTargetDate(raw, folded, refDate);
        changes.push('hedef tarih güncellendi');
      }
      updatedWidget = clampWidgetDimensions({
        type: 'countdown',
        title: nextTitle,
        w: nextDims.w,
        h: nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }

    case 'todo': {
      const items = [...target.props.items];
      const addMatch = raw.match(/(?:madde\s+ekle|görev\s+ekle|gorev\s+ekle|ekle)\s*[:\-]?\s*(.+)/i);
      const beforeAdd = raw.match(/(?:yapılacaklara|yapilacaklara|listeye)\s+(.+?)\s+ekle/i);
      const rawNew = beforeAdd?.[1] ?? addMatch?.[1];
      if (rawNew) {
        const cleanParts = rawNew
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 2);
        for (const p of cleanParts) {
          items.push({
            id: deterministicId('todo', `${items.length}:${p}`),
            text: p.charAt(0).toLocaleUpperCase('tr-TR') + p.slice(1),
            done: false,
          });
        }
        changes.push(`${cleanParts.length} yeni görev eklendi`);
      } else if (/(tamamlananlari temizle|bitenleri sil|clear done)/.test(folded)) {
        const filtered = items.filter((i) => !i.done);
        items.splice(0, items.length, ...filtered);
        changes.push('tamamlanan görevler temizlendi');
      }
      updatedWidget = clampWidgetDimensions({
        type: 'todo',
        title: nextTitle,
        w: nextDims.w,
        h: items.length > 5 ? Math.max(nextDims.h, 4) : nextDims.h,
        accent: nextAccent,
        props: { items },
      });
      break;
    }

    case 'weather': {
      const props = { ...target.props };
      for (const city of KNOWN_WEATHER_CITIES) {
        if (folded.includes(city.ascii)) {
          props.city = city.display;
          nextTitle = `${city.display} Hava Durumu`;
          changes.push(`şehir ${city.display} yapıldı`);
          break;
        }
      }
      if (/(tahmin|3 gun|haftalik|forecast)/.test(folded)) {
        props.showForecast = !/(gizle|kapat|kaldir)/.test(folded);
        changes.push(props.showForecast ? '3 günlük tahmin eklendi' : 'tahmin gizlendi');
      }
      if (/(fahrenheit|\bf\b)/.test(folded)) {
        props.unit = 'F';
        changes.push('birim °F yapıldı');
      } else if (/(celsius|santigrat|\bc\b)/.test(folded)) {
        props.unit = 'C';
        changes.push('birim °C yapıldı');
      }
      updatedWidget = clampWidgetDimensions({
        type: 'weather',
        title: nextTitle,
        w: nextDims.w,
        h: props.showForecast ? Math.max(nextDims.h, 3) : nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }

    case 'clock': {
      const props = { ...target.props };
      for (const tz of CITY_TIMEZONES) {
        if (tz.aliases.some((a) => folded.includes(a))) {
          props.timezone = tz.timezone;
          props.cityLabel = tz.cityLabel;
          nextTitle = `${tz.cityLabel} Saati`;
          changes.push(`saat dilimi ${tz.cityLabel} yapıldı`);
          break;
        }
      }
      if (/(analog)/.test(folded)) {
        props.showAnalog = !/(kapat|gizle|dijital)/.test(folded);
        changes.push(props.showAnalog ? 'analog kadran açıldı' : 'dijital görünüme geçildi');
      }
      if (/(12 saat|am\/pm|12h)/.test(folded)) {
        props.format = '12h';
        changes.push('12 saat formatına geçildi');
      } else if (/(24 saat|24h)/.test(folded)) {
        props.format = '24h';
        changes.push('24 saat formatına geçildi');
      }
      if (/(saniye|seconds)/.test(folded)) {
        props.showSeconds = !/(gizle|kapat|kaldir)/.test(folded);
        changes.push(props.showSeconds ? 'saniye açıldı' : 'saniye gizlendi');
      }
      updatedWidget = clampWidgetDimensions({
        type: 'clock',
        title: nextTitle,
        w: nextDims.w,
        h: props.showAnalog ? Math.max(nextDims.h, 3) : nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }

    case 'note': {
      const props = { ...target.props, tags: [...target.props.tags] };
      if (/(alinti|quote)/.test(folded)) {
        props.style = 'quote';
        changes.push('alıntı stili uygulandı');
      } else if (/(renkli|tinted|vurgulu)/.test(folded)) {
        props.style = 'tinted';
        changes.push('vurgulu kart stili uygulandı');
      }
      const appendMatch = raw.match(/(?:ekle|yaz)\s*[:\-]\s*(.+)/i);
      if (appendMatch && appendMatch[1]) {
        props.content = `${props.content}\n${appendMatch[1].trim()}`.trim();
        changes.push('not metni güncellendi');
      }
      updatedWidget = clampWidgetDimensions({
        type: 'note',
        title: nextTitle,
        w: nextDims.w,
        h: nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }

    case 'link': {
      const links = [...target.props.links];
      const urlMatch = raw.match(/https?:\/\/[^\s,;]+/i);
      if (urlMatch) {
        const url = urlMatch[0];
        let label = 'Yeni Bağlantı';
        try {
          label = new URL(url).hostname.replace(/^www\./, '');
        } catch {
          label = 'Yeni Bağlantı';
        }
        links.push({
          id: deterministicId('lnk', `${links.length}:${url}`),
          label,
          url,
          description: 'Kullanıcı isteğiyle eklendi',
        });
        changes.push(`"${label}" bağlantısı eklendi`);
      }
      updatedWidget = clampWidgetDimensions({
        type: 'link',
        title: nextTitle,
        w: nextDims.w,
        h: nextDims.h,
        accent: nextAccent,
        props: { links },
      });
      break;
    }

    case 'chart': {
      const props = { ...target.props, data: [...target.props.data] };
      if (/(cizgi|line)/.test(folded)) {
        props.chartType = 'line';
        changes.push('çizgi grafiğe dönüştürüldü');
      } else if (/(alan|area)/.test(folded)) {
        props.chartType = 'area';
        changes.push('alan grafiğe dönüştürüldü');
      } else if (/(sutun|cubuk|bar)/.test(folded)) {
        props.chartType = 'bar';
        changes.push('sütun grafiğe dönüştürüldü');
      }
      updatedWidget = clampWidgetDimensions({
        type: 'chart',
        title: nextTitle,
        w: nextDims.w,
        h: nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }

    case 'pomodoro': {
      const props = { ...target.props };
      const minMatch = folded.match(/(\d{1,3})\s*(?:dakika|dk|min)/);
      if (minMatch) {
        const mins = Math.max(5, Math.min(120, parseInt(minMatch[1], 10)));
        if (/(mola|break)/.test(folded)) {
          props.breakMinutes = Math.min(60, mins);
          changes.push(`mola süresi ${props.breakMinutes} dk yapıldı`);
        } else {
          props.focusMinutes = mins;
          changes.push(`odaklanma süresi ${mins} dk yapıldı`);
        }
      }
      updatedWidget = clampWidgetDimensions({
        type: 'pomodoro',
        title: nextTitle,
        w: nextDims.w,
        h: nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }

    case 'habit': {
      const props = { ...target.props };
      const numMatch = folded.match(/(\d+(?:[.,]\d+)?)/);
      if (numMatch && /(hedef|target|yap|cikar|artir)/.test(folded)) {
        const num = parseFloat(numMatch[1].replace(',', '.'));
        if (num > 0) {
          props.target = num;
          changes.push(`günlük hedef ${num} ${props.unit} yapıldı`);
        }
      }
      updatedWidget = clampWidgetDimensions({
        type: 'habit',
        title: nextTitle,
        w: nextDims.w,
        h: nextDims.h,
        accent: nextAccent,
        props,
      });
      break;
    }
  }

  const summary =
    changes.length > 0
      ? `"${target.title}" güncellendi: ${changes.join(', ')}.`
      : `"${target.title}" isteğin doğrultusunda iyileştirildi.`;

  return {
    action: 'update',
    targetWidgetId: target.id,
    summary,
    widget: updatedWidget,
  };
}

/**
 * Fully deterministic local intent parser & classifier.
 * Same inputs + same referenceIsoDate ALWAYS produce byte-for-byte identical JSON.
 */
export function runDeterministicLocalIntent(params: {
  intent: string;
  existingWidgets: ReadonlyArray<CanvasWidget>;
  focusedWidgetId?: string | null;
  referenceIsoDate?: string;
}): IntentDecision {
  const raw = params.intent.trim();
  const folded = foldTurkish(raw);
  const refDate = new Date(params.referenceIsoDate ?? '2026-12-23T12:00:00.000Z');
  const placementHint = detectPlacement(folded);

  // 1. Check if this intent refines or deletes an existing widget
  const targetWidget = detectTargetWidget(folded, params.existingWidgets, params.focusedWidgetId);
  if (targetWidget) {
    return buildRefinementDecision(raw, folded, targetWidget, refDate);
  }

  // 2. Classify new widget intent deterministically
  // Order matters: check explicit high-signal intents first
  if (/(pomodoro|odaklanma zamanlayici|calisma sayaci|focus timer)/.test(folded)) {
    const minsMatch = folded.match(/(\d{1,3})\s*(?:dakika|dk|min)/);
    const focusMinutes = minsMatch ? Math.max(5, Math.min(120, parseInt(minsMatch[1], 10))) : 25;
    const breakMinutes = focusMinutes >= 45 ? 10 : 5;
    const dims = applySizeCues(folded, { w: 4, h: 3 });
    const widget = clampWidgetDimensions({
      type: 'pomodoro' as const,
      title: 'Pomodoro Odak',
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'rose'),
      props: {
        focusMinutes,
        breakMinutes,
        sessionsCompleted: 0,
        goalSessions: 4,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `${focusMinutes}/${breakMinutes} dk Pomodoro odaklanma kutusu hazırlandı.`,
      widget,
    };
  }

  if (/(geri sayim|countdown|kac gun kaldi|kac gun var|sinavima|sinava|teslimine|mezuniyete|dogum gunune)/.test(folded)) {
    const targetIso = extractTargetDate(raw, folded, refDate);
    const showProgress = /(ilerleme|progress|cubuk|bar|yuzde)/.test(folded);
    let title = 'Geri Sayım';
    let subtitle = 'Hedef tarihe kalan süre';
    if (/(final)/.test(folded)) {
      title = 'Final Sınavı';
      subtitle = 'Sınav gününe geri sayım';
    } else if (/(vize)/.test(folded)) {
      title = 'Vize Sınavı';
      subtitle = 'Vize tarihine kalan süre';
    } else if (/(odev|teslim|deadline)/.test(folded)) {
      title = 'Ödev Teslimi';
      subtitle = 'Son teslim zamanı';
    } else if (/(mezuniyet)/.test(folded)) {
      title = 'Mezuniyet';
      subtitle = 'Büyük güne kalan süre';
    } else if (/(tatil|seyahat|ucus)/.test(folded)) {
      title = 'Tatil Geri Sayımı';
      subtitle = 'Yolculuğa kalan süre';
    }
    const dims = applySizeCues(folded, { w: 4, h: 2 });
    const widget = clampWidgetDimensions({
      type: 'countdown' as const,
      title,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'terracotta'),
      props: {
        target: targetIso,
        startedAt: new Date(refDate.getTime() - 14 * 86_400_000).toISOString(),
        subtitle,
        showProgress,
        showSeconds: true,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `"${title}" için canlı geri sayım kutusu oluşturuldu.`,
      widget,
    };
  }

  if (/(hava durum|weather|sicaklik|yagmur|gunesli)/.test(folded)) {
    const city = extractCityForWeather(raw, folded);
    const showForecast = /(tahmin|haftalik|3 gun|forecast)/.test(folded);
    const dims = applySizeCues(folded, { w: 4, h: showForecast ? 3 : 2 });
    const widget = clampWidgetDimensions({
      type: 'weather' as const,
      title: `${city} Hava Durumu`,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'indigo'),
      props: {
        city,
        unit: /(fahrenheit)/.test(folded) ? ('F' as const) : ('C' as const),
        showForecast,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `${city} için canlı hava durumu kutusu hazırlandı.`,
      widget,
    };
  }

  if (/(yapilacak|todo|gorev list|checklist|alisveris list|tasks)/.test(folded)) {
    const items = extractTodoItems(raw, folded);
    let title = 'Bugünkü Yapılacaklar';
    if (/(alisveris|market|shopping)/.test(folded)) title = 'Alışveriş Listesi';
    else if (/(haftalik|weekly)/.test(folded)) title = 'Haftalık Görevler';
    else if (/(sinav|ders|proje|odev)/.test(folded)) title = 'Proje Görevleri';

    const dims = applySizeCues(folded, { w: 4, h: 3 });
    const widget = clampWidgetDimensions({
      type: 'todo' as const,
      title,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'emerald'),
      props: { items },
    });
    return {
      action: 'create',
      placementHint,
      summary: `${items.length} maddelik "${title}" kutusu oluşturuldu.`,
      widget,
    };
  }

  if (/(grafi[kg]|chart|istatistik|harcama tablosu|calisma saatler|veri gorsel)/.test(folded)) {
    const parsed = extractChartData(raw, folded);
    const dims = applySizeCues(folded, { w: 6, h: 3 });
    const widget = clampWidgetDimensions({
      type: 'chart' as const,
      title: parsed.title,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'indigo'),
      props: {
        chartType: parsed.chartType,
        unit: parsed.unit,
        data: parsed.data,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `"${parsed.title}" (${parsed.chartType}) veri grafiği hazırlandı.`,
      widget,
    };
  }

  if (/(saat|clock|zaman dilimi|dunya saati|time in)/.test(folded)) {
    const foundTz =
      CITY_TIMEZONES.find((c) => c.aliases.some((a) => folded.includes(a))) ?? CITY_TIMEZONES[0];
    const showAnalog = /(analog)/.test(folded);
    const dims = applySizeCues(folded, { w: 3, h: showAnalog ? 3 : 2 });
    const widget = clampWidgetDimensions({
      type: 'clock' as const,
      title: `${foundTz.cityLabel} Saati`,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'slate'),
      props: {
        timezone: foundTz.timezone,
        cityLabel: foundTz.cityLabel,
        format: /(12 saat|am\/pm|12h)/.test(folded) ? ('12h' as const) : ('24h' as const),
        showSeconds: true,
        showAnalog,
        showDate: true,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `${foundTz.cityLabel} (${foundTz.timezone}) canlı saat kutusu hazırlandı.`,
      widget,
    };
  }

  if (/(su ic|bardak su|aliskanli[kg]|habit|sayfa kitap|adim taki[pb]|gunluk hedef|spor taki[pb])/.test(folded)) {
    const numMatch = folded.match(/(\d+(?:[.,]\d+)?)/);
    const isWater = /(su|bardak|water)/.test(folded);
    const isBook = /(kitap|sayfa|okuma|read)/.test(folded);
    const isSteps = /(adim|yuruyus|step)/.test(folded);

    const target = numMatch
      ? parseFloat(numMatch[1].replace(',', '.'))
      : isWater
        ? 8
        : isBook
          ? 30
          : isSteps
            ? 8000
            : 5;
    const unit = isWater ? 'bardak' : isBook ? 'sayfa' : isSteps ? 'adım' : 'hedef';
    const step = isSteps ? 1000 : isBook ? 5 : 1;
    const title = isWater
      ? 'Günlük Su Takibi'
      : isBook
        ? 'Kitap Okuma Hedefi'
        : isSteps
          ? 'Günlük Adım Takibi'
          : 'Alışkanlık Takibi';

    const dims = applySizeCues(folded, { w: 3, h: 2 });
    const widget = clampWidgetDimensions({
      type: 'habit' as const,
      title,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'emerald'),
      props: {
        unit,
        current: 0,
        target,
        step,
        streakDays: 1,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `Günlük ${target} ${unit} hedefli "${title}" kutusu oluşturuldu.`,
      widget,
    };
  }

  if (/(https?:\/\/|link|baglanti|yer imi|bookmark|kisayol|kaynaklar)/.test(folded)) {
    const extracted = extractLinks(raw, folded);
    const dims = applySizeCues(folded, { w: 4, h: 3 });
    const widget = clampWidgetDimensions({
      type: 'link' as const,
      title: extracted.title,
      w: dims.w,
      h: dims.h,
      accent: detectAccent(folded, 'amber'),
      props: {
        links: extracted.links,
      },
    });
    return {
      action: 'create',
      placementHint,
      summary: `${extracted.links.length} güvenli bağlantı içeren "${extracted.title}" kutusu hazırlandı.`,
      widget,
    };
  }

  // Fallback: rich editorial Note widget capturing the user's exact words
  const isQuote = /(alinti|soz|motto|quote)/.test(folded);
  const cleanedContent = raw
    .replace(/^(?:not\s*ekle|not\s*al|not|alıntı|alinti|hatırlatma|hatirlatma)\s*[:\-]?\s*/i, '')
    .trim();

  const dims = applySizeCues(folded, { w: 4, h: 2 });
  const widget = clampWidgetDimensions({
    type: 'note' as const,
    title: isQuote ? 'Günün Sözü' : 'Hızlı Not',
    w: dims.w,
    h: dims.h,
    accent: detectAccent(folded, 'amber'),
    props: {
      content: cleanedContent || raw,
      style: isQuote ? ('quote' as const) : ('paper' as const),
      tags: isQuote ? ['ilham'] : ['not'],
    },
  });

  return {
    action: 'create',
    placementHint,
    summary: isQuote ? 'Alıntı kartı hazırlandı.' : 'Düzenlenebilir not kartı hazırlandı.',
    widget,
  };
}
