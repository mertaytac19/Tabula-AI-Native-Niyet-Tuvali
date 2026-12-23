import { useRef } from 'react';
import {
  Download,
  Grid2x2,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
  Terminal,
  Upload,
} from 'lucide-react';
import type { AuthSession } from '../storage/authStore';
import type { FaultSimulationMode } from '../engine/llmClient';

interface TopBarProps {
  session: AuthSession;
  widgetCount: number;
  theme: 'light' | 'dark';
  faultMode: FaultSimulationMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenInspector: () => void;
  onOpenBusinessModel: () => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onSignOut: () => void;
}

export function TopBar({
  session,
  widgetCount,
  theme,
  faultMode,
  onToggleTheme,
  onOpenSettings,
  onOpenInspector,
  onOpenBusinessModel,
  onExportJson,
  onImportJson,
  onSignOut,
}: TopBarProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-8">
        {/* Brand + Canvas Counter */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <img src="./favicon.svg" alt="Tabula" className="h-6 w-6 rounded-md shadow-xs" />
            <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
              Tabula
            </span>
          </div>
          <span
            data-testid="widget-count-pill"
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono-num text-[11px] font-medium text-[var(--text-secondary)]"
          >
            {widgetCount} kutu
          </span>
        </div>

        {/* Studio Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenBusinessModel}
            className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:inline-flex"
          >
            <Grid2x2 className="h-3.5 w-3.5 text-[#c98718]" />
            <span>İş Modeli</span>
          </button>

          <button
            type="button"
            data-testid="open-inspector-btn"
            onClick={onOpenInspector}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              faultMode !== 'none'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {faultMode !== 'none' ? 'Z9 Hata Modu Aktif' : 'Şema & Test'}
            </span>
          </button>

          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Motoru</span>
          </button>

          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={onExportJson}
              title="Tuvali JSON olarak dışa aktar"
              aria-label="Tuvali dışa aktar"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="JSON tuval yedeğini içe aktar"
              aria-label="Tuval içe aktar"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onImportJson(reader.result);
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
            aria-label="Tema değiştir"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <div className="ml-1 flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1 pr-1 pl-2.5">
            <span
              data-testid="active-user-badge"
              className="max-w-[96px] truncate text-xs font-semibold text-[var(--text-primary)]"
            >
              @{session.username}
            </span>
            <button
              type="button"
              data-testid="logout-btn"
              onClick={onSignOut}
              title="Çıkış yap"
              aria-label="Çıkış yap"
              className="rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-rose-500/12 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
