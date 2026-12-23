import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  compact?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir bileşen hatası oluştu.',
    };
  }

  override componentDidCatch(_error: Error, _info: React.ErrorInfo): void {
    // Error captured cleanly by boundary so the rest of the canvas remains operational (Z9).
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.compact) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl bg-rose-500/10 p-4 text-center">
          <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
          <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
            {this.props.fallbackTitle ?? 'Bu kutu güvenli moda alındı'}
          </p>
          <p className="line-clamp-2 text-[11px] text-[var(--text-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-1 inline-flex items-center gap-1 rounded-md border border-rose-500/30 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
          >
            <RotateCcw className="h-3 w-3" /> Yeniden Dene
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="surface-card max-w-md rounded-2xl p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold">{this.props.fallbackTitle ?? 'Bir sorun oluştu'}</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Uygulama kendini koruma altına aldı. Verileriniz güvende; tuvali yeniden başlatabilirsiniz.
          </p>
          <p className="mt-2 rounded-lg bg-[var(--bg-surface-subtle)] p-2 font-mono text-xs text-[var(--text-muted)]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#18181b] px-4 py-2 text-sm font-medium text-white hover:opacity-90 dark:bg-white dark:text-[#18181b]"
          >
            <RotateCcw className="h-4 w-4" /> Tuvale Dön
          </button>
        </div>
      </div>
    );
  }
}
