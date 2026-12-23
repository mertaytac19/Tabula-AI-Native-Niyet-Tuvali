import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Cpu,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type { CanvasWidget } from '../schemas/widgetSchema';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

interface IntentDockProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (intent: string, options?: { forceLocal?: boolean }) => void;
  isLoading: boolean;
  focusedWidget: CanvasWidget | null;
  onClearFocus: () => void;
  engineLabel: string;
  errorMessage: string | null;
  onDismissError: () => void;
  onOpenSettings: () => void;
}

export function IntentDock({
  value,
  onChange,
  onSubmit,
  isLoading,
  focusedWidget,
  onClearFocus,
  engineLabel,
  errorMessage,
  onDismissError,
  onOpenSettings,
}: IntentDockProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const SpeechRecognitionAPI: SpeechCtor | undefined =
    typeof window !== 'undefined'
      ? ((window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor })
          .SpeechRecognition ||
          (window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor })
            .webkitSpeechRecognition)
      : undefined;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (focusedWidget) {
      inputRef.current?.focus();
    }
  }, [focusedWidget]);

  const toggleVoice = () => {
    setVoiceError(null);
    if (!SpeechRecognitionAPI) {
      setVoiceError('Tarayıcınız Web Speech API sesli girişi desteklemiyor. Yazarak devam edebilirsiniz.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'tr-TR';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        onChange(transcript.trim());
      };

      recognition.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed') {
          setVoiceError('Mikrofon izni reddedildi. Tarayıcı ayarlarından izin verebilirsiniz.');
        } else {
          setVoiceError('Ses algılanamadı, tekrar deneyin.');
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceError('Sesli giriş başlatılamadı.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || isLoading) return;
    onSubmit(value);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center px-4 pb-5">
      <div className="pointer-events-auto w-full max-w-2xl space-y-2">
        {/* Z9: Safe, clear, non-crashing Error Alert */}
        {(errorMessage || voiceError) && (
          <div
            role="alert"
            data-testid="intent-error-banner"
            className="animate-card-enter flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-50/95 px-4 py-3 text-xs text-rose-900 shadow-lg backdrop-blur dark:bg-rose-950/90 dark:text-rose-100"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div className="space-y-1">
                <p className="font-semibold">İşlem güvenli biçimde durduruldu</p>
                <p className="leading-relaxed opacity-90">{errorMessage || voiceError}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {errorMessage && value.trim() && (
                <button
                  type="button"
                  onClick={() => onSubmit(value, { forceLocal: true })}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                >
                  <RefreshCw className="h-3 w-3" /> Yerel Motorla Dene
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDismissError();
                  setVoiceError(null);
                }}
                aria-label="Hata mesajını kapat"
                className="rounded-lg p-1 hover:bg-rose-500/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Floating Intent Bar */}
        <form
          onSubmit={handleSubmit}
          className="surface-float rounded-2xl p-2 transition-all focus-within:border-[#d95d39]/60"
        >
          {focusedWidget && (
            <div
              data-testid="refine-context-badge"
              className="mb-1.5 flex items-center justify-between rounded-xl bg-[#d95d39]/10 px-3 py-1.5 text-xs"
            >
              <span className="flex items-center gap-1.5 font-medium text-[#b94422] dark:text-[#f08b6c]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  <strong>@{focusedWidget.title}</strong> iyileştiriliyor (örn. “ilerleme çubuğu
                  ekle”, “rengini yeşil yap”, “büyüt”)
                </span>
              </span>
              <button
                type="button"
                onClick={onClearFocus}
                aria-label="İyileştirme seçimini temizle"
                className="rounded-md p-0.5 hover:bg-[#d95d39]/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoice}
              title={listening ? 'Dinlemeyi durdur' : 'Sesli niyet söyle (Web Speech API)'}
              aria-label={listening ? 'Dinlemeyi durdur' : 'Sesli giriş'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all ${
                listening
                  ? 'animate-pulse bg-rose-600 text-white shadow-md'
                  : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              ref={inputRef}
              data-testid="intent-input"
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              disabled={isLoading}
              placeholder={
                focusedWidget
                  ? `"${focusedWidget.title}" kutusunu nasıl iyileştireyim?`
                  : 'Ne görmek istersin? (örn. "Final sınavıma geri sayım koy", "İstanbul hava durumu")'
              }
              className="h-10 flex-1 bg-transparent px-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />

            <button
              type="submit"
              data-testid="intent-submit"
              disabled={isLoading || !value.trim()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#18181b] px-4 text-xs font-semibold text-white transition-all hover:bg-[#d95d39] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-[#18181b] dark:hover:bg-[#d95d39] dark:hover:text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Hazırlanıyor</span>
                </>
              ) : (
                <>
                  <span>Oluştur</span>
                  <ArrowUp className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>

          <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-[var(--text-muted)]">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
            >
              <Cpu className="h-3 w-3 text-[#d95d39]" />
              <span className="font-mono-num">{engineLabel}</span>
            </button>
            <span className="hidden sm:inline">
              Kısayol: <kbd className="rounded border border-[var(--border-subtle)] px-1 font-mono-num text-[10px]">Ctrl+K</kbd> · Karar şema-doğrulamalı JSON ile üretilir
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
