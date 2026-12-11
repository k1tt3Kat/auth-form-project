export const DEMO_EMAIL = 'pinkie@example.com';
export const DEMO_PASSWORD = 'Pinkie2027!';
export const SESSION_KEY = 'pinkie-demo-session-v1';
export const TEMPORARY_DURATION = 60 * 60 * 1000;
export const REMEMBERED_DURATION = 7 * 24 * 60 * 60 * 1000;

export interface Session {
  version: 1;
  email: string;
  issuedAt: number;
  expiresAt: number;
}

export type Field = 'email' | 'password';
export interface LoginError {
  field: Field;
  message: string;
}

export function validateLogin(email: string, password: string): LoginError | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return { field: 'email', message: 'Введи почту в формате name@example.com.' };
  }
  if (
    password.length < 8 ||
    password.length > 128 ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return {
      field: 'password',
      message: 'Пароль должен содержать от 8 до 128 символов, латинскую букву и цифру.',
    };
  }
  if (email.trim().toLowerCase() !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
    return { field: 'password', message: 'Неверная почта или пароль. Попробуй ещё раз.' };
  }
  return null;
}

export function createSession(remember: boolean, now = Date.now()): Session {
  return {
    version: 1,
    email: DEMO_EMAIL,
    issuedAt: now,
    expiresAt: now + (remember ? REMEMBERED_DURATION : TEMPORARY_DURATION),
  };
}

export function parseSession(
  raw: string | null,
  maximumDuration: number,
  now = Date.now(),
): Session | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const record = data as Record<string, unknown>;
    const allowed = ['version', 'email', 'issuedAt', 'expiresAt'];
    if (
      Object.keys(record).some((key) => !allowed.includes(key)) ||
      record.version !== 1 ||
      record.email !== DEMO_EMAIL ||
      typeof record.issuedAt !== 'number' ||
      typeof record.expiresAt !== 'number' ||
      !Number.isSafeInteger(record.issuedAt) ||
      !Number.isSafeInteger(record.expiresAt) ||
      record.issuedAt < 0 ||
      record.issuedAt > now ||
      record.expiresAt <= now ||
      record.expiresAt <= record.issuedAt ||
      record.expiresAt - record.issuedAt > maximumDuration
    )
      return null;
    return {
      version: 1,
      email: record.email,
      issuedAt: record.issuedAt,
      expiresAt: record.expiresAt,
    };
  } catch {
    return null;
  }
}

export type StorageName = 'localStorage' | 'sessionStorage';

export function removeSession(name: StorageName): boolean {
  try {
    window[name].removeItem(SESSION_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearSessions(): boolean {
  const localCleared = removeSession('localStorage');
  const temporaryCleared = removeSession('sessionStorage');
  return localCleared && temporaryCleared;
}

function readSession(name: StorageName, maximumDuration: number): Session | null {
  try {
    const raw = window[name].getItem(SESSION_KEY);
    const session = parseSession(raw, maximumDuration);
    if (raw && !session) removeSession(name);
    return session;
  } catch {
    return null;
  }
}

export function restoreSession(): Session | null {
  const temporary = readSession('sessionStorage', TEMPORARY_DURATION);
  const remembered = readSession('localStorage', REMEMBERED_DURATION);
  if (temporary && (!remembered || temporary.issuedAt >= remembered.issuedAt)) {
    removeSession('localStorage');
    return temporary;
  }
  if (remembered) removeSession('sessionStorage');
  return remembered;
}

export function saveSession(session: Session, remember: boolean): boolean {
  clearSessions();
  try {
    window[remember ? 'localStorage' : 'sessionStorage'].setItem(
      SESSION_KEY,
      JSON.stringify({
        version: session.version,
        email: session.email,
        issuedAt: session.issuedAt,
        expiresAt: session.expiresAt,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function removeMatchingSession(session: Session): void {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      const raw = window[name].getItem(SESSION_KEY);
      if (!raw) continue;
      const data: unknown = JSON.parse(raw);
      if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
      const record = data as Record<string, unknown>;
      if (
        record.email === session.email &&
        record.issuedAt === session.issuedAt &&
        record.expiresAt === session.expiresAt
      )
        removeSession(name);
    } catch {
      continue;
    }
  }
}
