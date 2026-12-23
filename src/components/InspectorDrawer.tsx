import { AlertTriangle, CheckCircle2, ShieldAlert, Terminal, X } from 'lucide-react';
import type { FaultSimulationMode } from '../engine/llmClient';
import type { IntentTrace } from '../engine/intentService';
import { DETERMINISTIC_TEMPERATURE, SYSTEM_PROMPT_VERSION } from '../engine/promptTemplate';
import { WIDGET_TYPES } from '../schemas/widgetSchema';

interface InspectorDrawerProps {
  traces: IntentTrace[];
  faultMode: FaultSimulationMode;
  onChangeFaultMode: (mode: FaultSimulationMode) => void;
  onClose: () => void;
}

const FAULT_OPTIONS: Array<{ id: FaultSimulationMode; label: string; desc: string }> = [
  { id: 'none', label: 'Normal', desc: 'Gerçek / yerel motor normal çalışır' },
  { id: 'malformed_json', label: 'Bozuk JSON', desc: 'Yarım kesilmiş JSON yanıtı simüle et' },
  { id: 'schema_violation', label: 'Şema & XSS İhlali', desc: 'Bilinmeyen tip + <script> çıktısı' },
  { id: 'timeout', label: 'Zaman Aşımı', desc: 'AbortController 12sn timeout simülasyonu' },
  { id: 'api_error', label: 'API 503 Hatası', desc: 'Sağlayıcı kesintisi simülasyonu' },
];

export function InspectorDrawer({
  traces,
  faultMode,
  onChangeFaultMode,
  onClose,
}: InspectorDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <aside
        data-testid="inspector-drawer"
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#d95d39]" />
            <div>
              <h2 className="text-sm font-bold">Karar Defteri & Şema Denetçisi</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                “İçerik Kodsa Test Edilir” · Decision, Not Generate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Denetçiyi kapat"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="widget-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {/* Determinism Contract */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Determinizm Sözleşmesi
            </h3>
            <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono-num text-xs">
              <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">TEMPERATURE</span>
                <strong className="text-[#1f8a65]">{DETERMINISTIC_TEMPERATURE}</strong>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">PROMPT SÜRÜMÜ</span>
                <strong>{SYSTEM_PROMPT_VERSION}</strong>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">KATALOG</span>
                <strong>{WIDGET_TYPES.length} bileşen (Zod)</strong>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">HTML / XSS</span>
                <strong className="text-[#1f8a65]">Kapalı (Saf JSON)</strong>
              </div>
            </div>
          </section>

          {/* Z9 Fault Simulator */}
          <section className="rounded-2xl border border-[var(--border-subtle)] p-4">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-rose-500" />
              <h3 className="text-xs font-bold">Z9 Hata Yönetimi Simülatörü</h3>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Aşağıdan bir hata senaryosu seçip niyet göndererek uygulamanın bozuk çıktı, şema
              ihlali veya API kesintisinde çökmediğini canlı test edebilirsin.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {FAULT_OPTIONS.map((opt) => {
                const active = faultMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`fault-mode-${opt.id}`}
                    onClick={() => onChangeFaultMode(opt.id)}
                    className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                      active
                        ? opt.id === 'none'
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-rose-500 bg-rose-500/10'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Trace Log */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Son Karar Kayıtları ({traces.length})
              </h3>
            </div>

            {traces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--text-muted)]">
                Henüz niyet gönderilmedi. Bir kutu oluşturduğunda burada doğrulanmış JSON kararını
                ve gecikme bilgisini göreceksin.
              </div>
            ) : (
              traces.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">“{t.intent}”</p>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        t.status === 'valid'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {t.status === 'valid' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {t.status === 'valid' ? 'PASS' : t.status === 'rejected' ? 'REJECTED' : 'ERROR'}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-2 font-mono-num text-[10px] text-[var(--text-muted)]">
                    <span>{t.model}</span>
                    <span>· temp={t.temperature}</span>
                    <span>· {t.latencyMs}ms</span>
                    <span>· ~${t.estimatedCostUsd.toFixed(5)}</span>
                  </div>

                  {t.errorMessage && (
                    <p className="mt-2 rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
                      {t.errorMessage}
                    </p>
                  )}

                  <pre className="widget-scroll mt-2 max-h-48 overflow-auto rounded-xl bg-[var(--bg-surface)] p-2.5 font-mono-num text-[10px] leading-relaxed text-[var(--text-secondary)]">
                    {t.rawJson}
                  </pre>
                </div>
              ))
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
