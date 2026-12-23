import {
  CanvasExportSchema,
  CanvasWidgetSchema,
  type CanvasWidget,
} from '../schemas/widgetSchema';
import { z } from 'zod';

export type EngineProvider = 'auto' | 'local' | 'gemini' | 'openrouter' | 'proxy';

export interface AISettings {
  provider: EngineProvider;
  geminiApiKey: string;
  geminiModel: string;
  openRouterApiKey: string;
  openRouterModel: string;
  proxyUrl: string;
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'auto',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  openRouterApiKey: '',
  openRouterModel: 'meta-llama/llama-3.3-70b-instruct:free',
  proxyUrl: '/api/intent',
};

function canvasStorageKey(username: string): string {
  return `tabula:user:${username}:canvas:v1`;
}

function themeStorageKey(username: string): string {
  return `tabula:user:${username}:theme:v1`;
}

function aiSettingsKey(username: string): string {
  return `tabula:user:${username}:ai-settings:v1`;
}

/**
 * Loads a user's widgets strictly isolated by username.
 * New users always start with an empty array (Z2: Boş tuval).
 */
export function loadUserWidgets(username: string): CanvasWidget[] {
  try {
    const raw = localStorage.getItem(canvasStorageKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const result = z.array(CanvasWidgetSchema).safeParse(parsed);
    if (!result.success) {
      return [];
    }
    return result.data;
  } catch {
    return [];
  }
}

export function saveUserWidgets(username: string, widgets: CanvasWidget[]): void {
  localStorage.setItem(canvasStorageKey(username), JSON.stringify(widgets));
}

export function loadUserTheme(username: string): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(themeStorageKey(username));
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveUserTheme(username: string, theme: 'light' | 'dark'): void {
  localStorage.setItem(themeStorageKey(username), theme);
}

export function loadAISettings(username: string): AISettings {
  try {
    const raw = localStorage.getItem(aiSettingsKey(username));
    if (!raw) return { ...DEFAULT_AI_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_AI_SETTINGS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

export function saveAISettings(username: string, settings: AISettings): void {
  localStorage.setItem(aiSettingsKey(username), JSON.stringify(settings));
}

export function exportCanvasJson(widgets: CanvasWidget[]): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      widgets,
    },
    null,
    2
  );
}

export function importCanvasJson(
  rawJson: string
): { ok: true; widgets: CanvasWidget[] } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const validated = CanvasExportSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        ok: false,
        error: 'İçe aktarılan JSON dosyası Tabula şemasına uymuyor.',
      };
    }
    return { ok: true, widgets: validated.data.widgets };
  } catch {
    return {
      ok: false,
      error: 'Geçersiz JSON dosyası. Dosya bozulmuş olabilir.',
    };
  }
}
