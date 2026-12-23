import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  getActiveSession,
  signOut,
  type AuthSession,
} from './storage/authStore';
import {
  DEFAULT_AI_SETTINGS,
  exportCanvasJson,
  importCanvasJson,
  loadAISettings,
  loadUserTheme,
  loadUserWidgets,
  saveAISettings,
  saveUserTheme,
  saveUserWidgets,
  type AISettings,
} from './storage/canvasStore';
import {
  applyLayoutWithPush,
  findNextAvailableSlot,
  type GridRect,
} from './engine/gridEngine';
import {
  getActiveEngineLabel,
  type FaultSimulationMode,
} from './engine/llmClient';
import { resolveUserIntent, type IntentTrace } from './engine/intentService';
import type { CanvasWidget } from './schemas/widgetSchema';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { TopBar } from './components/TopBar';
import { CanvasGrid, type PendingPreview } from './components/CanvasGrid';
import { IntentDock } from './components/IntentDock';
import { AISettingsModal } from './components/AISettingsModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { BusinessModelModal } from './components/BusinessModelModal';

interface ToastNotice {
  id: number;
  message: string;
  undoWidget?: CanvasWidget;
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => getActiveSession());
  const [widgets, setWidgets] = useState<CanvasWidget[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [aiSettings, setAiSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);

  const [intentInput, setIntentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [focusedWidgetId, setFocusedWidgetId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [showBusinessModel, setShowBusinessModel] = useState(false);
  const [faultMode, setFaultMode] = useState<FaultSimulationMode>('none');
  const [traces, setTraces] = useState<IntentTrace[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Load isolated per-user state whenever session changes (Z1, Z2, Z7)
  useEffect(() => {
    if (!session) {
      setWidgets([]);
      setPendingPreview(null);
      setFocusedWidgetId(null);
      setErrorMessage(null);
      setTraces([]);
      return;
    }
    setWidgets(loadUserWidgets(session.username));
    setTheme(loadUserTheme(session.username));
    setAiSettings(loadAISettings(session.username));
    setPendingPreview(null);
    setFocusedWidgetId(null);
    setErrorMessage(null);
  }, [session]);

  // Apply theme class to document root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const showToast = useCallback((message: string, undoWidget?: CanvasWidget) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, undoWidget });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5000);
  }, []);

  const persistWidgets = useCallback(
    (updater: (prev: CanvasWidget[]) => CanvasWidget[]) => {
      setWidgets((prev) => {
        const next = updater(prev);
        if (session) {
          saveUserWidgets(session.username, next);
        }
        return next;
      });
    },
    [session]
  );

  // Keyboard Escape dismisses preview / focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingPreview) {
          setPendingPreview(null);
          showToast('Önizleme iptal edildi.');
        } else if (focusedWidgetId) {
          setFocusedWidgetId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPreview, focusedWidgetId, showToast]);

  const handleSubmitIntent = useCallback(
    async (rawIntent: string, options?: { forceLocal?: boolean }) => {
      setErrorMessage(null);
      setIsLoading(true);
      try {
        const outcome = await resolveUserIntent({
          intent: rawIntent,
          existingWidgets: widgets,
          focusedWidgetId,
          settings: aiSettings,
          faultSimulation: options?.forceLocal ? 'none' : faultMode,
          forceLocal: options?.forceLocal,
        });

        setTraces((prev) => [outcome.trace, ...prev].slice(0, 25));

        if (!outcome.ok) {
          setErrorMessage(outcome.error);
          return;
        }

        const nowIso = new Date().toISOString();
        const decision = outcome.decision;

        if (decision.action === 'create') {
          const slot = findNextAvailableSlot(
            decision.widget.w,
            decision.widget.h,
            widgets,
            decision.placementHint ?? 'auto'
          );
          const draftWidget: CanvasWidget = {
            ...decision.widget,
            id: `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            x: slot.x,
            y: slot.y,
            pinned: false,
            locked: false,
            version: 1,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          setPendingPreview({
            mode: 'create',
            summary: decision.summary,
            widget: draftWidget,
          });
          setIntentInput('');
          return;
        }

        if (decision.action === 'update') {
          const existing = widgets.find((w) => w.id === decision.targetWidgetId);
          if (!existing) {
            setErrorMessage('Güncellenecek kutu tuvalde bulunamadı.');
            return;
          }
          const updatedDraft: CanvasWidget = {
            ...decision.widget,
            id: existing.id,
            x: existing.x,
            y: existing.y,
            w: decision.widget.w,
            h: decision.widget.h,
            pinned: existing.pinned,
            locked: existing.locked,
            version: existing.version + 1,
            createdAt: existing.createdAt,
            updatedAt: nowIso,
          };
          setPendingPreview({
            mode: 'update',
            summary: decision.summary,
            widget: updatedDraft,
            targetWidgetId: existing.id,
          });
          setIntentInput('');
          return;
        }

        if (decision.action === 'delete') {
          const existing = widgets.find((w) => w.id === decision.targetWidgetId);
          if (!existing) {
            setErrorMessage('Silinecek kutu tuvalde bulunamadı.');
            return;
          }
          setPendingPreview({
            mode: 'delete',
            summary: decision.summary,
            widget: existing,
            targetWidgetId: existing.id,
          });
          setIntentInput('');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [widgets, focusedWidgetId, aiSettings, faultMode]
  );

  // Z4: Confirm "Saklayayım mı?" -> Pin/Update/Delete
  const handleConfirmPreview = useCallback(() => {
    if (!pendingPreview) return;

    if (pendingPreview.mode === 'create') {
      const pinnedWidget: CanvasWidget = {
        ...pendingPreview.widget,
        pinned: true,
        updatedAt: new Date().toISOString(),
      };
      persistWidgets((prev) => [...prev, pinnedWidget]);
      showToast(`"${pinnedWidget.title}" tuvale sabitlendi.`);
    } else if (pendingPreview.mode === 'update' && pendingPreview.targetWidgetId) {
      const nextWidget = pendingPreview.widget;
      persistWidgets((prev) => {
        const replaced = prev.map((w) =>
          w.id === pendingPreview.targetWidgetId ? nextWidget : w
        );
        return applyLayoutWithPush(
          nextWidget.id,
          { x: nextWidget.x, y: nextWidget.y, w: nextWidget.w, h: nextWidget.h },
          replaced
        );
      });
      showToast(`"${nextWidget.title}" iyileştirildi (v${nextWidget.version}).`);
    } else if (pendingPreview.mode === 'delete' && pendingPreview.targetWidgetId) {
      const removed = widgets.find((w) => w.id === pendingPreview.targetWidgetId);
      persistWidgets((prev) => prev.filter((w) => w.id !== pendingPreview.targetWidgetId));
      if (removed) {
        showToast(`"${removed.title}" tuvalden kaldırıldı.`, removed);
      }
    }

    setPendingPreview(null);
    setFocusedWidgetId(null);
  }, [pendingPreview, persistWidgets, showToast, widgets]);

  // Z4: Reject "Hayır" -> Discard preview cleanly
  const handleRejectPreview = useCallback(() => {
    if (!pendingPreview) return;
    setPendingPreview(null);
    showToast('Önizleme kaydedilmeden kaldırıldı.');
  }, [pendingPreview, showToast]);

  // Z5: Move & Resize with zero-overlap neighbor push reflow
  const handleMoveOrResize = useCallback(
    (widgetId: string, rect: GridRect) => {
      const nowIso = new Date().toISOString();
      persistWidgets((prev) =>
        applyLayoutWithPush(widgetId, rect, prev).map((w) =>
          w.id === widgetId ? { ...w, updatedAt: nowIso } : w
        )
      );
    },
    [persistWidgets]
  );

  // Inline interactive widget mutations (todo checkboxes, note typing, habit counter, etc.)
  const handleUpdateWidgetProps = useCallback(
    (widgetId: string, nextProps: CanvasWidget['props']) => {
      persistWidgets((prev) =>
        prev.map((w) =>
          w.id === widgetId
            ? ({ ...w, props: nextProps, updatedAt: new Date().toISOString() } as CanvasWidget)
            : w
        )
      );
    },
    [persistWidgets]
  );

  const handleToggleLock = useCallback(
    (widgetId: string) => {
      persistWidgets((prev) =>
        prev.map((w) => (w.id === widgetId ? { ...w, locked: !w.locked } : w))
      );
    },
    [persistWidgets]
  );

  // Z6: Direct Delete with Undo
  const handleDeleteWidget = useCallback(
    (widgetId: string) => {
      const removed = widgets.find((w) => w.id === widgetId);
      persistWidgets((prev) => prev.filter((w) => w.id !== widgetId));
      if (focusedWidgetId === widgetId) setFocusedWidgetId(null);
      if (removed) {
        showToast(`"${removed.title}" silindi.`, removed);
      }
    },
    [widgets, persistWidgets, focusedWidgetId, showToast]
  );

  const handleUndoDelete = useCallback(
    (widget: CanvasWidget) => {
      persistWidgets((prev) => {
        if (prev.some((w) => w.id === widget.id)) return prev;
        return [...prev, widget];
      });
      setToast(null);
    },
    [persistWidgets]
  );

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (session) saveUserTheme(session.username, next);
  };

  const handleSaveAISettings = (next: AISettings) => {
    setAiSettings(next);
    if (session) saveAISettings(session.username, next);
    showToast('AI motoru ayarları kaydedildi.');
  };

  const handleExportJson = () => {
    const json = exportCanvasJson(widgets);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabula-${session?.username ?? 'tuval'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Tuval JSON yedeği indirildi.');
  };

  const handleImportJson = (raw: string) => {
    const result = importCanvasJson(raw);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    persistWidgets(() => result.widgets);
    showToast(`${result.widgets.length} kutu içe aktarıldı.`);
  };

  const handleSignOut = () => {
    signOut();
    setSession(null);
  };

  if (!session) {
    return (
      <ErrorBoundary>
        <LoginScreen onAuthenticated={(s) => setSession(s)} />
      </ErrorBoundary>
    );
  }

  const focusedWidget = widgets.find((w) => w.id === focusedWidgetId) ?? null;

  return (
    <ErrorBoundary>
      <div className="canvas-dot-grid flex min-h-screen flex-col">
        <TopBar
          session={session}
          widgetCount={widgets.length}
          theme={theme}
          faultMode={faultMode}
          onToggleTheme={handleToggleTheme}
          onOpenSettings={() => setShowSettings(true)}
          onOpenInspector={() => setShowInspector(true)}
          onOpenBusinessModel={() => setShowBusinessModel(true)}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onSignOut={handleSignOut}
        />

        <CanvasGrid
          widgets={widgets}
          pendingPreview={pendingPreview}
          focusedWidgetId={focusedWidgetId}
          onMoveOrResize={handleMoveOrResize}
          onUpdateProps={handleUpdateWidgetProps}
          onToggleLock={handleToggleLock}
          onSelectRefine={(w) =>
            setFocusedWidgetId((curr) => (curr === w.id ? null : w.id))
          }
          onDelete={handleDeleteWidget}
          onConfirmPreview={handleConfirmPreview}
          onRejectPreview={handleRejectPreview}
          onSuggestPrompt={(text) => setIntentInput(text)}
        />

        <IntentDock
          value={intentInput}
          onChange={setIntentInput}
          onSubmit={handleSubmitIntent}
          isLoading={isLoading}
          focusedWidget={focusedWidget}
          onClearFocus={() => setFocusedWidgetId(null)}
          engineLabel={getActiveEngineLabel(aiSettings)}
          errorMessage={errorMessage}
          onDismissError={() => setErrorMessage(null)}
          onOpenSettings={() => setShowSettings(true)}
        />

        {/* Subtle Centered Top Toast with Undo Support */}
        {toast && (
          <div
            role="status"
            data-testid="status-toast"
            className="animate-card-enter fixed top-[62px] left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#18181b] px-4 py-2 text-xs font-medium text-white shadow-xl dark:bg-white dark:text-[#18181b]"
          >
            <span>{toast.message}</span>
            {toast.undoWidget && (
              <button
                type="button"
                onClick={() => handleUndoDelete(toast.undoWidget!)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#d95d39] px-2 py-1 text-[11px] font-semibold text-white hover:opacity-90"
              >
                <RotateCcw className="h-3 w-3" /> Geri Al
              </button>
            )}
          </div>
        )}

        {showSettings && (
          <AISettingsModal
            settings={aiSettings}
            onSave={handleSaveAISettings}
            onClose={() => setShowSettings(false)}
          />
        )}

        {showInspector && (
          <InspectorDrawer
            traces={traces}
            faultMode={faultMode}
            onChangeFaultMode={setFaultMode}
            onClose={() => setShowInspector(false)}
          />
        )}

        {showBusinessModel && (
          <BusinessModelModal onClose={() => setShowBusinessModel(false)} />
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
