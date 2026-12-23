import { useState } from 'react';
import { Check, Cpu, KeyRound, ShieldCheck, X } from 'lucide-react';
import type { AISettings, EngineProvider } from '../storage/canvasStore';

interface AISettingsModalProps {
  settings: AISettings;
  onSave: (next: AISettings) => void;
  onClose: () => void;
}

const PROVIDER_OPTIONS: Array<{ id: EngineProvider; title: string; subtitle: string; cost: string }> = [
  {
    id: 'auto',
    title: 'Otomatik (Önerilen)',
    subtitle: 'API anahtarı giriliyse LLM kullanır; yoksa anahtarsız deterministik yerel motorla anında çalışır.',
    cost: '$0.00 / ücretsiz',
  },
  {
    id: 'local',
    title: 'Deterministik Yerel Motor',
    subtitle: 'Sıfır ağ bağımlılığı, 0 ms gecikme, %100 tekrarlanabilir Türkçe & İngilizce niyet çözümleyici.',
    cost: '$0.00 / sorgu',
  },
  {
    id: 'gemini',
    title: 'Google Gemini Flash (BYOK)',
    subtitle: 'temperature: 0 ve JSON şeması ile doğrudan Gemini REST API. Ücretsiz katman destekli.',
    cost: '~$0.00004 / sorgu (Free Tier: $0)',
  },
  {
    id: 'openrouter',
    title: 'OpenRouter Ücretsiz Modeller (BYOK)',
    subtitle: 'Llama 3.3 / Qwen 3 / Gemma 3 ücretsiz katman modelleriyle yapılandırılmış JSON çıkışı.',
    cost: '$0.00 (:free modeller)',
  },
  {
    id: 'proxy',
    title: 'Vercel Serverless Proxy (/api/intent)',
    subtitle: 'API anahtarını yalnızca sunucu tarafında tutan güvenli proxy (Vercel deploy ile aktif).',
    cost: 'Sunucu anahtarı ile',
  },
];

export function AISettingsModal({ settings, onSave, onClose }: AISettingsModalProps) {
  const [draft, setDraft] = useState<AISettings>(settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="surface-card animate-card-enter max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d95d39]/12 text-[#d95d39]">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">AI Karar Motoru Ayarları</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Tüm sağlayıcılar <code className="font-mono-num">temperature: 0</code> ve katı Zod
                şemasıyla çalışır.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            {PROVIDER_OPTIONS.map((opt) => {
              const active = draft.provider === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, provider: opt.id }))}
                  className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                    active
                      ? 'border-[#d95d39] bg-[#d95d39]/[0.06]'
                      : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <span>{opt.title}</span>
                      <span className="rounded-md bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">
                        {opt.cost}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {opt.subtitle}
                    </p>
                  </div>
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-[#d95d39] bg-[#d95d39] text-white'
                        : 'border-[var(--border-strong)]'
                    }`}
                  >
                    {active && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>

          {(draft.provider === 'gemini' || draft.provider === 'auto') && (
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <KeyRound className="h-3.5 w-3.5 text-[#d95d39]" />
                <span>Google Gemini API Anahtarı (İsteğe Bağlı BYOK)</span>
              </div>
              <input
                type="password"
                value={draft.geminiApiKey}
                onChange={(e) => setDraft((d) => ({ ...d, geminiApiKey: e.target.value }))}
                placeholder="AIzaSy... (boş bırakılırsa yerel motor kullanılır)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-num text-xs outline-none focus:border-[#d95d39]"
              />
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-[var(--text-muted)]">Model:</label>
                <select
                  value={draft.geminiModel}
                  onChange={(e) => setDraft((d) => ({ ...d, geminiModel: e.target.value }))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono-num text-xs outline-none"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                  <option value="gemini-2.0-flash-lite">gemini-2.0-flash-lite</option>
                </select>
              </div>
            </div>
          )}

          {draft.provider === 'openrouter' && (
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <KeyRound className="h-3.5 w-3.5 text-[#4f5bd5]" />
                <span>OpenRouter API Anahtarı (BYOK)</span>
              </div>
              <input
                type="password"
                value={draft.openRouterApiKey}
                onChange={(e) => setDraft((d) => ({ ...d, openRouterApiKey: e.target.value }))}
                placeholder="sk-or-v1-..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-num text-xs outline-none focus:border-[#4f5bd5]"
              />
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-[var(--text-muted)]">Model:</label>
                <select
                  value={draft.openRouterModel}
                  onChange={(e) => setDraft((d) => ({ ...d, openRouterModel: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono-num text-xs outline-none"
                >
                  <option value="meta-llama/llama-3.3-70b-instruct:free">
                    meta-llama/llama-3.3-70b-instruct:free
                  </option>
                  <option value="qwen/qwen3-8b:free">qwen/qwen3-8b:free</option>
                  <option value="google/gemma-3-27b-it:free">google/gemma-3-27b-it:free</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-3 text-[11px] text-emerald-800 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="leading-relaxed">
              <strong>Anahtar Güvenliği:</strong> Girdiğiniz API anahtarı yalnızca bu tarayıcının{' '}
              <code className="font-mono-num">localStorage</code> alanında tutulur; kod deposuna
              gömülmez ve üçüncü taraflara gönderilmez.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#18181b] px-5 py-2 text-xs font-semibold text-white hover:bg-[#d95d39] dark:bg-white dark:text-[#18181b] dark:hover:bg-[#d95d39] dark:hover:text-white"
            >
              Ayarları Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
