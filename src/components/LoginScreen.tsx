import { useState } from 'react';
import { ArrowRight, Layers, ShieldCheck, Sparkles, User } from 'lucide-react';
import {
  listExistingUsernames,
  signInOrRegister,
  signInQuickGuest,
  type AuthSession,
} from '../storage/authStore';

interface LoginScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

export function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const existingUsers = listExistingUsernames();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await signInOrRegister({
        username,
        displayName: mode === 'register' ? displayName : undefined,
        passcode,
        mode,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthenticated(result.session);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickEnter = async (quickName: string) => {
    setError(null);
    const session = await signInQuickGuest(quickName);
    onAuthenticated(session);
  };

  return (
    <div className="canvas-dot-grid flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-12">
        {/* Left Editorial Column */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 shadow-xs">
            <img src="./favicon.svg" alt="Tabula" className="h-5 w-5 rounded" />
            <span className="text-xs font-semibold tracking-wide text-[var(--text-primary)]">
              TABULA · AI-NATIVE TUVAL
            </span>
          </div>

          <h1 className="font-editorial text-5xl leading-[1.05] tracking-tight text-[var(--text-primary)] sm:text-6xl">
            Boş tuvalden <span className="italic text-[#d95d39]">niyetle</span> doğan kişisel
            çalışma alanın.
          </h1>

          <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Hazır panolar yok. Giriş yaptığında seni bomboş bir tuval karşılar. Ne istediğini sade
            bir dille yaz veya söyle; yapay zekâ şema-doğrulamalı bir kutu önersin, sen
            onayladığında tuvaline sabitlensin.
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            <div className="surface-card rounded-2xl p-3.5">
              <Layers className="mb-2 h-4 w-4 text-[#d95d39]" />
              <div className="text-xs font-semibold">Sıfırdan Başlar</div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Her yeni kullanıcı tamamen boş bir tuvalle başlar.
              </p>
            </div>
            <div className="surface-card rounded-2xl p-3.5">
              <ShieldCheck className="mb-2 h-4 w-4 text-[#1f8a65]" />
              <div className="text-xs font-semibold">Decision, Not Generate</div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Serbest HTML yok; tüm kutular katı Zod JSON şemasıyla doğrulanır.
              </p>
            </div>
            <div className="surface-card rounded-2xl p-3.5">
              <Sparkles className="mb-2 h-4 w-4 text-[#4f5bd5]" />
              <div className="text-xs font-semibold">Konuştukça Olgunlaşır</div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Sürükle, boyutlandır, yeni niyetlerle mevcut kutuları iyileştir.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <div className="surface-card mx-auto max-w-md rounded-3xl p-6 sm:p-8">
            <div className="mb-6 flex rounded-xl bg-[var(--bg-surface-subtle)] p-1">
              <button
                type="button"
                data-testid="auth-tab-register"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Yeni Hesap
              </button>
              <button
                type="button"
                data-testid="auth-tab-login"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Giriş Yap
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-username"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Kullanıcı Adı
                </label>
                <input
                  id="auth-username"
                  data-testid="auth-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ör. mert.aydin"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[#d95d39]"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-displayname"
                    className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Görünen Ad <span className="font-normal text-[var(--text-muted)]">(isteğe bağlı)</span>
                  </label>
                  <input
                    id="auth-displayname"
                    data-testid="auth-displayname"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="ör. Mert"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[#d95d39]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-passcode"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Parola
                </label>
                <input
                  id="auth-passcode"
                  data-testid="auth-passcode"
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="En az 3 karakter"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[#d95d39]"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  data-testid="auth-error"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                data-testid="auth-submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#18181b] py-3 text-sm font-semibold text-white transition-all hover:bg-[#d95d39] disabled:opacity-50 dark:bg-white dark:text-[#18181b] dark:hover:bg-[#d95d39] dark:hover:text-white"
              >
                <span>{mode === 'register' ? 'Boş Tuvalimi Oluştur' : 'Tuvalime Gir'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span className="text-[11px] font-medium text-[var(--text-muted)]">veya hızlı dene</span>
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="quick-login-demo"
                onClick={() => handleQuickEnter('demo')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                <User className="h-3.5 w-3.5 text-[#d95d39]" /> @demo
              </button>
              <button
                type="button"
                data-testid="quick-login-misafir"
                onClick={() => handleQuickEnter('misafir')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                <User className="h-3.5 w-3.5 text-[#4f5bd5]" /> @misafir
              </button>
            </div>

            {existingUsers.length > 0 && (
              <div className="mt-4 rounded-xl bg-[var(--bg-surface-subtle)]/70 p-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Bu tarayıcıdaki hesaplar (ayrı tuvaller)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {existingUsers.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setUsername(u);
                        setError(null);
                      }}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      @{u}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-4 text-center text-[11px] text-[var(--text-muted)]">
              Her kullanıcı kendi izole yerel oturumuna ve kalıcı tuvaline sahiptir (Z1 & Z7).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
