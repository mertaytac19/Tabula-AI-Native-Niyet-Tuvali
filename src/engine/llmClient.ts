import {
  IntentDecisionSchema,
  formatZodError,
  type CanvasWidget,
  type IntentDecision,
} from '../schemas/widgetSchema';
import {
  DETERMINISTIC_TEMPERATURE,
  buildSystemPrompt,
  buildUserMessage,
} from './promptTemplate';
import type { AISettings } from '../storage/canvasStore';

export type FaultSimulationMode =
  | 'none'
  | 'malformed_json'
  | 'schema_violation'
  | 'timeout'
  | 'api_error';

export interface LLMCallResult {
  decision: IntentDecision;
  rawText: string;
  model: string;
  providerUsed: 'proxy' | 'gemini' | 'openrouter';
  estimatedCostUsd: number;
}

const REQUEST_TIMEOUT_MS = 12_000;

export function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

/**
 * Strictly parses and validates an untrusted LLM JSON string against our Zod schema.
 * Rejects malformed JSON, missing fields, unknown widget types, and XSS payloads (Z9).
 */
export function parseAndValidateDecision(rawText: string):
  | { ok: true; decision: IntentDecision; cleanedJson: string }
  | { ok: false; error: string; rawText: string } {
  const cleaned = stripMarkdownCodeFences(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      error:
        'Yapay zekâ geçersiz (bozuk) JSON döndürdü. Güvenlik gereği çıktı reddedildi; sayfa etkilenmedi.',
      rawText,
    };
  }

  const validated = IntentDecisionSchema.safeParse(parsed);
  if (!validated.success) {
    return {
      ok: false,
      error: `${formatZodError(validated.error)} — Şemaya uymayan çıktı güvenli biçimde reddedildi.`,
      rawText: cleaned,
    };
  }

  return { ok: true, decision: validated.data, cleanedJson: cleaned };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        `İstek ${Math.round(timeoutMs / 1000)} saniye içinde yanıt vermedi (zaman aşımı). Tekrar deneyebilir veya yerel deterministik motoru kullanabilirsiniz.`
      );
    }
    throw new Error(
      'Yapay zekâ sunucusuna ulaşılamadı. İnternet bağlantınızı veya API ayarlarınızı kontrol edin.'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiDirect(params: {
  apiKey: string;
  model: string;
  intent: string;
  existingWidgets: ReadonlyArray<CanvasWidget>;
  focusedWidgetId?: string | null;
  referenceIsoDate: string;
}): Promise<LLMCallResult> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent?key=${encodeURIComponent(params.apiKey.trim())}`;

  const body = {
    system_instruction: {
      parts: [{ text: buildSystemPrompt(params.referenceIsoDate) }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: buildUserMessage(
              params.intent,
              params.existingWidgets,
              params.focusedWidgetId
            ),
          },
        ],
      },
    ],
    generationConfig: {
      temperature: DETERMINISTIC_TEMPERATURE,
      topP: 1,
      responseMimeType: 'application/json',
      maxOutputTokens: 1024,
    },
  };

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error(
        `Gemini API anahtarı geçersiz veya yetkisiz (HTTP ${res.status}). Ayarlar menüsünden anahtarınızı kontrol edin.`
      );
    }
    if (res.status === 429) {
      throw new Error(
        'Gemini ücretsiz katman hız sınırına ulaşıldı (HTTP 429). Kısa süre bekleyin veya Yerel Deterministik Motoru seçin.'
      );
    }
    throw new Error(`Gemini API sunucu hatası döndürdü (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini API boş yanıt döndürdü.');
  }

  const parsed = parseAndValidateDecision(rawText);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }

  return {
    decision: parsed.decision,
    rawText: parsed.cleanedJson,
    model: params.model,
    providerUsed: 'gemini',
    estimatedCostUsd: 0.00004,
  };
}

export async function callOpenRouterDirect(params: {
  apiKey: string;
  model: string;
  intent: string;
  existingWidgets: ReadonlyArray<CanvasWidget>;
  focusedWidgetId?: string | null;
  referenceIsoDate: string;
}): Promise<LLMCallResult> {
  const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey.trim()}`,
      'X-Title': 'Tabula AI-Native Canvas',
    },
    body: JSON.stringify({
      model: params.model,
      temperature: DETERMINISTIC_TEMPERATURE,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt(params.referenceIsoDate) },
        {
          role: 'user',
          content: buildUserMessage(
            params.intent,
            params.existingWidgets,
            params.focusedWidgetId
          ),
        },
      ],
    }),
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error(`OpenRouter API anahtarı geçersiz (HTTP ${res.status}).`);
    }
    if (res.status === 429) {
      throw new Error('OpenRouter ücretsiz model hız sınırına ulaşıldı (HTTP 429).');
    }
    throw new Error(`OpenRouter sunucu hatası (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error('OpenRouter boş yanıt döndürdü.');
  }

  const parsed = parseAndValidateDecision(rawText);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }

  return {
    decision: parsed.decision,
    rawText: parsed.cleanedJson,
    model: params.model,
    providerUsed: 'openrouter',
    estimatedCostUsd: params.model.includes(':free') ? 0 : 0.00012,
  };
}

export async function callServerlessProxy(params: {
  proxyUrl: string;
  intent: string;
  existingWidgets: ReadonlyArray<CanvasWidget>;
  focusedWidgetId?: string | null;
  referenceIsoDate: string;
}): Promise<LLMCallResult> {
  const res = await fetchWithTimeout(params.proxyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      intent: params.intent,
      focusedWidgetId: params.focusedWidgetId ?? null,
      existingWidgets: params.existingWidgets,
      referenceIsoDate: params.referenceIsoDate,
    }),
  });

  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({}));
    const msg =
      typeof errPayload?.error === 'string'
        ? errPayload.error
        : `Sunucu proxy hatası (HTTP ${res.status})`;
    throw new Error(msg);
  }

  const data = (await res.json()) as { rawText?: string; model?: string; estimatedCostUsd?: number };
  if (!data.rawText) {
    throw new Error('Sunucu proxy beklenen JSON çıktısını döndürmedi.');
  }

  const parsed = parseAndValidateDecision(data.rawText);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }

  return {
    decision: parsed.decision,
    rawText: parsed.cleanedJson,
    model: data.model ?? 'vercel-proxy',
    providerUsed: 'proxy',
    estimatedCostUsd: data.estimatedCostUsd ?? 0.00004,
  };
}

export async function runSimulatedFault(fault: FaultSimulationMode): Promise<never> {
  if (fault === 'timeout') {
    await new Promise((r) => setTimeout(r, 350));
    throw new Error(
      'Zaman aşımı (Simülasyon · Z9): Yapay zekâ servisi 12 saniye içinde yanıt vermedi. Sayfa çalışmaya devam ediyor.'
    );
  }
  if (fault === 'api_error') {
    await new Promise((r) => setTimeout(r, 200));
    throw new Error(
      'API Sunucu Hatası (Simülasyon · HTTP 503): Sağlayıcı geçici olarak erişilemiyor. Yerel deterministik motorla devam edebilirsiniz.'
    );
  }
  if (fault === 'malformed_json') {
    const res = parseAndValidateDecision('{ "action": "create", "widget": { bozuk json ');
    throw new Error(res.ok ? 'Beklenmeyen başarı' : res.error);
  }
  // schema_violation (XSS / unknown type)
  const badOutput = JSON.stringify({
    action: 'create',
    summary: 'Saldırgan çıktı',
    widget: {
      type: 'raw_html_iframe',
      title: '<script>alert("xss")</script>',
      w: 99,
      h: 99,
      props: { html: '<img src=x onerror=alert(1)>' },
    },
  });
  const res = parseAndValidateDecision(badOutput);
  throw new Error(res.ok ? 'Beklenmeyen başarı' : res.error);
}

export function getActiveEngineLabel(settings: AISettings): string {
  if (settings.provider === 'gemini' || (settings.provider === 'auto' && settings.geminiApiKey.trim())) {
    return `${settings.geminiModel} · temp=0`;
  }
  if (
    settings.provider === 'openrouter' ||
    (settings.provider === 'auto' && settings.openRouterApiKey.trim())
  ) {
    return `OpenRouter · temp=0`;
  }
  if (settings.provider === 'proxy') {
    return 'Vercel Proxy · temp=0';
  }
  return 'Deterministik Yerel Motor · temp=0';
}
