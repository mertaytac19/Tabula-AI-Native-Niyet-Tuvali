/**
 * Self-contained Vercel Serverless Function: /api/intent
 * Zero external runtime imports so Vercel bundles it reliably under ESM ("type": "module").
 * Keeps GEMINI_API_KEY / OPENROUTER_API_KEY strictly on the server (never exposed to browser).
 */

const DETERMINISTIC_TEMPERATURE = 0;

interface CompactWidget {
  id: string;
  type: string;
  title: string;
  w: number;
  h: number;
  accent: string;
  props: Record<string, unknown>;
}

interface VercelRequest {
  method?: string;
  body?: {
    intent?: string;
    existingWidgets?: CompactWidget[];
    focusedWidgetId?: string | null;
    referenceIsoDate?: string;
  };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
}

function buildSystemPrompt(referenceIsoDate: string): string {
  return `Sen Tabula AI-Native Tuval'ın deterministik karar motorusun ("decision, not generate").
Görevin: Kullanıcının Türkçe veya İngilizce niyetini YALNIZCA geçerli, katı JSON formatında bir widget kararına dönüştürmektir.
ASLA HTML, CSS, JavaScript, markdown kod bloğu (\`\`\`) veya açıklama metni üretme. Yalnızca ham JSON nesnesi döndür.

Referans tarih/saat (ISO 8601): ${referenceIsoDate}

Desteklenen 9 bileşen türü ve şemaları:
1. "countdown": props = { "target": ISO-8601 string, "startedAt"?: ISO-8601 string, "subtitle"?: string, "showProgress": boolean, "showSeconds": boolean } (w: 3-8, h: 2-5)
2. "todo": props = { "items": [{ "id": string, "text": string, "done": boolean }] } (w: 3-8, h: 2-7)
3. "weather": props = { "city": string, "unit": "C" | "F", "showForecast": boolean } (w: 3-8, h: 2-5)
4. "clock": props = { "timezone": valid IANA string, "cityLabel": string, "format": "24h" | "12h", "showSeconds": boolean, "showAnalog": boolean, "showDate": boolean } (w: 2-6, h: 2-5)
5. "note": props = { "content": string, "style": "paper" | "tinted" | "quote", "tags": string[] } (w: 2-8, h: 2-6)
6. "link": props = { "links": [{ "id": string, "label": string, "url": "https://...", "description"?: string }] } (w: 3-8, h: 2-6)
7. "chart": props = { "chartType": "bar" | "line" | "area", "unit": string, "data": [{ "label": string, "value": number }] (2-16 items) } (w: 4-12, h: 3-6)
8. "pomodoro": props = { "focusMinutes": int 1-120, "breakMinutes": int 1-60, "sessionsCompleted": int >=0, "goalSessions": int 1-12 } (w: 3-6, h: 2-5)
9. "habit": props = { "unit": string, "current": number >=0, "target": number >0, "step": number >0, "streakDays": int >=0 } (w: 3-6, h: 2-4)

Accent: "terracotta" | "indigo" | "emerald" | "amber" | "rose" | "slate"
Aksiyonlar:
- { "action": "create", "summary": "...", "placementHint": "auto", "widget": { "type": "...", "title": "...", "w": 4, "h": 2, "accent": "terracotta", "props": { ... } } }
- { "action": "update", "targetWidgetId": "...", "summary": "...", "widget": { ... } }
- { "action": "delete", "targetWidgetId": "...", "summary": "..." }`;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Yalnızca POST istekleri kabul edilir.' });
    return;
  }

  const intent = typeof req.body?.intent === 'string' ? req.body.intent.trim() : '';
  if (!intent || intent.length > 600) {
    res.status(400).json({ error: 'Geçerli bir niyet metni (1–600 karakter) gönderilmelidir.' });
    return;
  }

  const existingWidgets = Array.isArray(req.body?.existingWidgets)
    ? req.body.existingWidgets.map((w) => ({
        id: w.id,
        type: w.type,
        title: w.title,
        w: w.w,
        h: w.h,
        accent: w.accent,
        props: w.props,
      }))
    : [];
  const focusedWidgetId = req.body?.focusedWidgetId ?? null;
  const referenceIsoDate =
    typeof req.body?.referenceIsoDate === 'string'
      ? req.body.referenceIsoDate
      : new Date().toISOString();

  const geminiKey = process.env.GEMINI_API_KEY;
  const openRouterKey = process.env.OPENROUTER_API_KEY;

  if (!geminiKey && !openRouterKey) {
    res.status(503).json({
      error:
        'Sunucuda GEMINI_API_KEY veya OPENROUTER_API_KEY tanımlı değil. İstemci BYOK veya Yerel Deterministik Motoru kullanabilirsiniz.',
    });
    return;
  }

  const userPayload = JSON.stringify({ intent, focusedWidgetId, existingWidgets });

  try {
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: buildSystemPrompt(referenceIsoDate) }] },
            contents: [{ role: 'user', parts: [{ text: userPayload }] }],
            generationConfig: {
              temperature: DETERMINISTIC_TEMPERATURE,
              topP: 1,
              responseMimeType: 'application/json',
              maxOutputTokens: 1024,
            },
          }),
        }
      );

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: `Gemini API hatası (HTTP ${upstream.status}).` });
        return;
      }

      const data = (await upstream.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      res.status(200).json({ rawText, model, estimatedCostUsd: 0.00004 });
      return;
    }

    const model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free';
    const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openRouterKey}`,
        'X-Title': 'Tabula AI-Native Canvas',
      },
      body: JSON.stringify({
        model,
        temperature: DETERMINISTIC_TEMPERATURE,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildSystemPrompt(referenceIsoDate) },
          { role: 'user', content: userPayload },
        ],
      }),
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({ error: `OpenRouter hatası (HTTP ${upstream.status}).` });
      return;
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data.choices?.[0]?.message?.content ?? '';
    res.status(200).json({ rawText, model, estimatedCostUsd: 0 });
  } catch {
    res.status(502).json({ error: 'Yapay zekâ servisine proxy üzerinden bağlanılamadı.' });
  }
}
