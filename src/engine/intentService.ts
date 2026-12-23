import type { CanvasWidget, IntentDecision } from '../schemas/widgetSchema';
import type { AISettings } from '../storage/canvasStore';
import {
  callGeminiDirect,
  callOpenRouterDirect,
  callServerlessProxy,
  parseAndValidateDecision,
  runSimulatedFault,
  type FaultSimulationMode,
} from './llmClient';
import { runDeterministicLocalIntent } from './localIntentEngine';
import { DETERMINISTIC_TEMPERATURE, SYSTEM_PROMPT_VERSION } from './promptTemplate';

export interface IntentTrace {
  id: string;
  timestamp: string;
  intent: string;
  engine: 'gemini' | 'openrouter' | 'proxy' | 'local';
  model: string;
  temperature: number;
  promptVersion: string;
  latencyMs: number;
  estimatedCostUsd: number;
  status: 'valid' | 'rejected' | 'error';
  rawJson: string;
  errorMessage?: string;
}

export type ResolveIntentOutcome =
  | { ok: true; decision: IntentDecision; trace: IntentTrace }
  | { ok: false; error: string; trace: IntentTrace };

export async function resolveUserIntent(params: {
  intent: string;
  existingWidgets: ReadonlyArray<CanvasWidget>;
  focusedWidgetId?: string | null;
  settings: AISettings;
  faultSimulation?: FaultSimulationMode;
  forceLocal?: boolean;
}): Promise<ResolveIntentOutcome> {
  const startedAt = performance.now();
  const referenceIsoDate = new Date().toISOString();
  const traceId = `tr_${Date.now().toString(36)}`;
  const cleanedIntent = params.intent.trim();

  if (!cleanedIntent) {
    const error = 'Lütfen tuvalde ne görmek istediğinizi yazın veya sesle söyleyin.';
    return {
      ok: false,
      error,
      trace: {
        id: traceId,
        timestamp: referenceIsoDate,
        intent: cleanedIntent,
        engine: 'local',
        model: 'tabula-deterministic-v1',
        temperature: DETERMINISTIC_TEMPERATURE,
        promptVersion: SYSTEM_PROMPT_VERSION,
        latencyMs: 0,
        estimatedCostUsd: 0,
        status: 'rejected',
        rawJson: '{}',
        errorMessage: error,
      },
    };
  }

  // Z9 Interactive Fault Injection (for testing error resilience without breaking app)
  if (!params.forceLocal && params.faultSimulation && params.faultSimulation !== 'none') {
    try {
      await runSimulatedFault(params.faultSimulation);
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Simüle edilmiş hata.';
      return {
        ok: false,
        error,
        trace: {
          id: traceId,
          timestamp: referenceIsoDate,
          intent: cleanedIntent,
          engine: 'proxy',
          model: `fault-sim:${params.faultSimulation}`,
          temperature: DETERMINISTIC_TEMPERATURE,
          promptVersion: SYSTEM_PROMPT_VERSION,
          latencyMs: Math.round(performance.now() - startedAt),
          estimatedCostUsd: 0,
          status:
            params.faultSimulation === 'schema_violation' ||
            params.faultSimulation === 'malformed_json'
              ? 'rejected'
              : 'error',
          rawJson:
            params.faultSimulation === 'malformed_json'
              ? '{ "action": "create", "widget": { bozuk json'
              : params.faultSimulation === 'schema_violation'
                ? '{ "type": "raw_html_iframe", "title": "<script>alert(1)</script>" }'
                : '{}',
          errorMessage: error,
        },
      };
    }
  }

  const { settings } = params;

  try {
    // 1. Explicit or BYOK Gemini
    if (
      !params.forceLocal &&
      (settings.provider === 'gemini' ||
        (settings.provider === 'auto' && settings.geminiApiKey.trim().length > 0))
    ) {
      if (!settings.geminiApiKey.trim()) {
        throw new Error(
          'Gemini seçili ancak API anahtarı girilmemiş. AI Motoru Ayarlarından anahtar ekleyin veya Yerel Motoru seçin.'
        );
      }
      const res = await callGeminiDirect({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        intent: cleanedIntent,
        existingWidgets: params.existingWidgets,
        focusedWidgetId: params.focusedWidgetId,
        referenceIsoDate,
      });
      return {
        ok: true,
        decision: res.decision,
        trace: {
          id: traceId,
          timestamp: referenceIsoDate,
          intent: cleanedIntent,
          engine: 'gemini',
          model: res.model,
          temperature: DETERMINISTIC_TEMPERATURE,
          promptVersion: SYSTEM_PROMPT_VERSION,
          latencyMs: Math.round(performance.now() - startedAt),
          estimatedCostUsd: res.estimatedCostUsd,
          status: 'valid',
          rawJson: res.rawText,
        },
      };
    }

    // 2. Explicit or BYOK OpenRouter
    if (
      !params.forceLocal &&
      (settings.provider === 'openrouter' ||
        (settings.provider === 'auto' && settings.openRouterApiKey.trim().length > 0))
    ) {
      if (!settings.openRouterApiKey.trim()) {
        throw new Error(
          'OpenRouter seçili ancak API anahtarı girilmemiş. AI Motoru Ayarlarından anahtar ekleyin veya Yerel Motoru seçin.'
        );
      }
      const res = await callOpenRouterDirect({
        apiKey: settings.openRouterApiKey,
        model: settings.openRouterModel,
        intent: cleanedIntent,
        existingWidgets: params.existingWidgets,
        focusedWidgetId: params.focusedWidgetId,
        referenceIsoDate,
      });
      return {
        ok: true,
        decision: res.decision,
        trace: {
          id: traceId,
          timestamp: referenceIsoDate,
          intent: cleanedIntent,
          engine: 'openrouter',
          model: res.model,
          temperature: DETERMINISTIC_TEMPERATURE,
          promptVersion: SYSTEM_PROMPT_VERSION,
          latencyMs: Math.round(performance.now() - startedAt),
          estimatedCostUsd: res.estimatedCostUsd,
          status: 'valid',
          rawJson: res.rawText,
        },
      };
    }

    // 3. Explicit Vercel Proxy
    if (!params.forceLocal && settings.provider === 'proxy') {
      const res = await callServerlessProxy({
        proxyUrl: settings.proxyUrl,
        intent: cleanedIntent,
        existingWidgets: params.existingWidgets,
        focusedWidgetId: params.focusedWidgetId,
        referenceIsoDate,
      });
      return {
        ok: true,
        decision: res.decision,
        trace: {
          id: traceId,
          timestamp: referenceIsoDate,
          intent: cleanedIntent,
          engine: 'proxy',
          model: res.model,
          temperature: DETERMINISTIC_TEMPERATURE,
          promptVersion: SYSTEM_PROMPT_VERSION,
          latencyMs: Math.round(performance.now() - startedAt),
          estimatedCostUsd: res.estimatedCostUsd,
          status: 'valid',
          rawJson: res.rawText,
        },
      };
    }

    // 4. Default / Auto fallback: Deterministic Local Intent Engine (validated through the exact same Zod schema!)
    const candidate = runDeterministicLocalIntent({
      intent: cleanedIntent,
      existingWidgets: params.existingWidgets,
      focusedWidgetId: params.focusedWidgetId,
      referenceIsoDate,
    });
    const serialized = JSON.stringify(candidate, null, 2);
    const validated = parseAndValidateDecision(serialized);
    if (!validated.ok) {
      throw new Error(validated.error);
    }

    return {
      ok: true,
      decision: validated.decision,
      trace: {
        id: traceId,
        timestamp: referenceIsoDate,
        intent: cleanedIntent,
        engine: 'local',
        model: 'tabula-deterministic-v1',
        temperature: DETERMINISTIC_TEMPERATURE,
        promptVersion: SYSTEM_PROMPT_VERSION,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
        estimatedCostUsd: 0,
        status: 'valid',
        rawJson: validated.cleanedJson,
      },
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
    return {
      ok: false,
      error,
      trace: {
        id: traceId,
        timestamp: referenceIsoDate,
        intent: cleanedIntent,
        engine:
          settings.provider === 'gemini'
            ? 'gemini'
            : settings.provider === 'openrouter'
              ? 'openrouter'
              : settings.provider === 'proxy'
                ? 'proxy'
                : 'local',
        model: settings.provider === 'gemini' ? settings.geminiModel : settings.openRouterModel,
        temperature: DETERMINISTIC_TEMPERATURE,
        promptVersion: SYSTEM_PROMPT_VERSION,
        latencyMs: Math.round(performance.now() - startedAt),
        estimatedCostUsd: 0,
        status: error.includes('Şema') || error.includes('JSON') ? 'rejected' : 'error',
        rawJson: '{}',
        errorMessage: error,
      },
    };
  }
}
