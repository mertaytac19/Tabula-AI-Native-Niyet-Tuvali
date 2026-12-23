import { useState } from 'react';
import { Grid2x2, Sparkles, TrendingUp, X } from 'lucide-react';

interface BusinessModelModalProps {
  onClose: () => void;
}

export function BusinessModelModal({ onClose }: BusinessModelModalProps) {
  const [sponsoredCells, setSponsoredCells] = useState(4);
  const [pricePerCell, setPricePerCell] = useState(5);

  const grossMonthly = sponsoredCells * pricePerCell;
  const platformFee = grossMonthly * 0.15;
  const creatorNet = grossMonthly - platformFee;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="surface-card animate-card-enter max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c98718]/15 text-[#c98718]">
              <Grid2x2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Tabula İş Modeli — Sponsorlu Kare Ekonomisi</h2>
              <p className="text-xs text-[var(--text-muted)]">
                İlham: Alex Tew (Million Dollar Homepage, 2005) & Shayla Wolfe’un reklam duvarı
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

        <div className="mt-4 space-y-5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <p>
            Tabula’da kişisel tuval her zaman <strong>reklamsız ve ücretsiz</strong> başlar.
            Ancak tuvalini <em>herkese açık profil / portföy / çalışma panosu</em> (link-in-bio)
            olarak paylaşan içerik üreticileri ve öğrenciler, 12 sütunluk tuvaldeki boş grid
            karelerinden seçtiklerini şeffaf biçimde <strong>“Sponsorlu Kare”</strong> olarak
            kiralayabilir.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-3.5">
              <div className="text-[11px] font-bold text-[var(--text-primary)]">1. Kişisel (Ücretsiz)</div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Sınırsız yerel kutu, BYOK veya ücretsiz deterministik motor, sıfır reklam.
              </p>
            </div>
            <div className="rounded-2xl border border-[#d95d39]/40 bg-[#d95d39]/[0.06] p-3.5">
              <div className="text-[11px] font-bold text-[#b94422] dark:text-[#f08b6c]">
                2. Tabula Pro ($4/ay)
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Bulut senkronizasyonu, özel alan adı, canlı API webhook kutuları ve sınırsız LLM
                kotası.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-3.5">
              <div className="text-[11px] font-bold text-[var(--text-primary)]">
                3. Vitrin Pazarı (%15)
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Herkese açık tuvallerde kiralanan grid karelerinden şeffaf platform komisyonu.
              </p>
            </div>
          </div>

          {/* Interactive Revenue Simulator */}
          <div className="rounded-2xl border border-[var(--border-subtle)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <TrendingUp className="h-4 w-4 text-[#1f8a65]" />
                Kare Kiralama Simülatörü
              </span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                12×6 Tuval = 72 Kare
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="flex justify-between text-[11px] font-medium">
                  <span>Kiralanan Kare Sayısı</span>
                  <strong className="font-mono-num">{sponsoredCells} kare</strong>
                </span>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={sponsoredCells}
                  onChange={(e) => setSponsoredCells(Number(e.target.value))}
                  className="w-full accent-[#d95d39]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="flex justify-between text-[11px] font-medium">
                  <span>Kare Başına Aylık Ücret</span>
                  <strong className="font-mono-num">${pricePerCell} / kare</strong>
                </span>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={pricePerCell}
                  onChange={(e) => setPricePerCell(Number(e.target.value))}
                  className="w-full accent-[#d95d39]"
                />
              </label>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-surface-subtle)] p-3 text-center font-mono-num">
              <div>
                <span className="block text-[10px] text-[var(--text-muted)]">TOPLAM</span>
                <strong className="text-sm text-[var(--text-primary)]">${grossMonthly}/ay</strong>
              </div>
              <div>
                <span className="block text-[10px] text-[var(--text-muted)]">ÜRETİCİ (%85)</span>
                <strong className="text-sm text-[#1f8a65]">${creatorNet.toFixed(1)}/ay</strong>
              </div>
              <div>
                <span className="block text-[10px] text-[var(--text-muted)]">TABULA (%15)</span>
                <strong className="text-sm text-[#d95d39]">${platformFee.toFixed(1)}/ay</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-dashed border-[var(--border-strong)] p-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#d95d39]" />
              <span className="text-[11px]">
                <strong>Not:</strong> İş modeli isteğe bağlı tasarım konseptidir; kişisel tuvalinizde
                asla istenmeyen reklam gösterilmez.
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-xl bg-[#18181b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#d95d39] dark:bg-white dark:text-[#18181b]"
            >
              Anladım
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
