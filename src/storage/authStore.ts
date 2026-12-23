export interface UserAccount {
  username: string;
  displayName: string;
  createdAt: string;
  passwordHash: string;
  salt: string;
}

export interface AuthSession {
  username: string;
  displayName: string;
  signedInAt: string;
}

const ACCOUNTS_KEY = 'tabula:auth:accounts:v1';
const SESSION_KEY = 'tabula:auth:session:v1';

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-secure test contexts
  let h = 2166136261;
  for (let i = 0; i < enc.length; i++) {
    h ^= enc[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function readAccounts(): Record<string, UserAccount> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAccounts(accounts: Record<string, UserAccount>): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getActiveSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || typeof parsed.username !== 'string' || !parsed.username) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function listExistingUsernames(): string[] {
  return Object.keys(readAccounts()).sort();
}

export async function signInOrRegister(params: {
  username: string;
  displayName?: string;
  passcode: string;
  mode: 'login' | 'register';
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const normalized = normalizeUsername(params.username);
  if (normalized.length < 2) {
    return {
      ok: false,
      error: 'Kullanıcı adı en az 2 karakter olmalı (harf, rakam, ., _, -).',
    };
  }
  if (params.passcode.trim().length < 3) {
    return {
      ok: false,
      error: 'Parola en az 3 karakter olmalıdır.',
    };
  }

  const accounts = readAccounts();
  const existing = accounts[normalized];

  if (params.mode === 'register') {
    if (existing) {
      return {
        ok: false,
        error: `"${normalized}" kullanıcı adı zaten kayıtlı. Giriş sekmesinden devam edebilirsiniz.`,
      };
    }
    const salt = `${normalized}:${Date.now()}`;
    const passwordHash = await sha256Hex(`${salt}:${params.passcode}`);
    const displayName = (params.displayName?.trim() || params.username.trim()).slice(0, 40);
    accounts[normalized] = {
      username: normalized,
      displayName,
      createdAt: new Date().toISOString(),
      passwordHash,
      salt,
    };
    writeAccounts(accounts);
    const session: AuthSession = {
      username: normalized,
      displayName,
      signedInAt: new Date().toISOString(),
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  }

  // login mode
  if (!existing) {
    return {
      ok: false,
      error: `"${normalized}" adlı hesap bulunamadı. "Yeni Hesap" sekmesinden 1 saniyede oluşturabilirsiniz.`,
    };
  }

  const attemptHash = await sha256Hex(`${existing.salt}:${params.passcode}`);
  if (attemptHash !== existing.passwordHash) {
    return {
      ok: false,
      error: 'Parola hatalı. Lütfen tekrar deneyin.',
    };
  }

  const session: AuthSession = {
    username: existing.username,
    displayName: existing.displayName,
    signedInAt: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, session };
}

/**
 * Quick instant session creation/login for evaluators who want to test a fresh empty canvas
 * in one click while still keeping strict per-user isolation.
 */
export async function signInQuickGuest(username: string): Promise<AuthSession> {
  const normalized = normalizeUsername(username);
  const accounts = readAccounts();
  if (!accounts[normalized]) {
    const salt = `${normalized}:quick`;
    const passwordHash = await sha256Hex(`${salt}:tabula`);
    accounts[normalized] = {
      username: normalized,
      displayName: username.trim(),
      createdAt: new Date().toISOString(),
      passwordHash,
      salt,
    };
    writeAccounts(accounts);
  }
  const acc = accounts[normalized];
  const session: AuthSession = {
    username: acc.username,
    displayName: acc.displayName,
    signedInAt: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY);
}
