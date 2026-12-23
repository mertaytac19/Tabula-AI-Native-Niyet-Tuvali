/**
 * Vercel Serverless Function: /api/intent
 * Keeps GEMINI_API_KEY / OPENROUTER_API_KEY strictly on the server (never exposed to browser).
 * Enforces temperature: 0 and JSON output per "İçerik Kodsa Test Edilir" deterministic design.
 */
import { buildSystemPrompt, buildUserMessage, DETERMINISTIC_TEMPERATURE } from '../src/engine/promptTemplate';
import type { CanvasWidget } from '../src/schemas/widgetSchema';

interface VercelRequest {
  method?: string;
  body?: {
    intent?: string;
    existingWidgets?: CanvasWidget[];
    focusedWidgetId?: string | null;
    referenceIsoDate?: string;
  };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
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

  const existingWidgets = Array.isArray(req.body?.existingWidgets) ? req.body.existingWidgets : [];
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
            contents: [
              {
                role: 'user',
                parts: [{ text: buildUserMessage(intent, existingWidgets, focusedWidgetId) }],
              },
            ],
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
          { role: 'user', content: buildUserMessage(intent, existingWidgets, focusedWidgetId) },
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
