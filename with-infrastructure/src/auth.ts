export interface Credentials {
  email: string;
  password: string;
}

export interface FieldErrors {
  email?: string;
  password?: string;
}

export interface Session {
  version: 1;
  email: string;
  issuedAt: number;
  expiresAt: number;
}

export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEMO: Readonly<Credentials> = {
  email: 'pinkie@example.com',
  password: 'Pinkie2027!',
};
export const SESSION_KEY = 'pinkie-demo-session-v1';
export const TEMPORARY_DURATION = 60 * 60 * 1000;
export const REMEMBERED_DURATION = 7 * 24 * TEMPORARY_DURATION;
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

export function validateCredentials({ email, password }: Credentials): FieldErrors {
  const errors: FieldErrors = {};
  const normalized = normalizeEmail(email);
  if (!normalized || normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    errors.email = 'Введи почту в формате name@example.com.';
  }
  if (
    password.length < 8 ||
    password.length > 128 ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    errors.password = 'Пароль должен содержать от 8 до 128 символов, латинскую букву и цифру.';
  }
  return errors;
}

export function authenticate(credentials: Credentials): boolean {
  return normalizeEmail(credentials.email) === DEMO.email && credentials.password === DEMO.password;
}

export function createSession(remember: boolean, now = Date.now()): Session {
  return {
    version: 1,
    email: DEMO.email,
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
    if (
      Object.keys(data).some((key) => !['version', 'email', 'issuedAt', 'expiresAt'].includes(key))
    ) {
      return null;
    }
    if (!('version' in data) || data.version !== 1) return null;
    if (!('email' in data) || data.email !== DEMO.email) return null;
    if (!('issuedAt' in data) || typeof data.issuedAt !== 'number') return null;
    if (!('expiresAt' in data) || typeof data.expiresAt !== 'number') return null;
    if (
      !Number.isSafeInteger(data.issuedAt) ||
      !Number.isSafeInteger(data.expiresAt) ||
      data.issuedAt < 0 ||
      data.issuedAt > now ||
      data.expiresAt <= now ||
      data.expiresAt <= data.issuedAt ||
      data.expiresAt - data.issuedAt > maximumDuration
    )
      return null;
    return {
      version: 1,
      email: DEMO.email,
      issuedAt: data.issuedAt,
      expiresAt: data.expiresAt,
    };
  } catch {
    return null;
  }
}

export function removeSession(storage: StoragePort): boolean {
  try {
    storage.removeItem(SESSION_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearSessions(local: StoragePort, temporary: StoragePort): boolean {
  const localCleared = removeSession(local);
  const temporaryCleared = removeSession(temporary);
  return localCleared && temporaryCleared;
}

function readFrom(storage: StoragePort, maximumDuration: number, now: number): Session | null {
  try {
    const raw = storage.getItem(SESSION_KEY);
    const session = parseSession(raw, maximumDuration, now);
    if (!session && raw) removeSession(storage);
    return session;
  } catch {
    return null;
  }
}

export function restoreSession(
  local: StoragePort,
  temporary: StoragePort,
  now = Date.now(),
): Session | null {
  const remembered = readFrom(local, REMEMBERED_DURATION, now);
  const tab = readFrom(temporary, TEMPORARY_DURATION, now);
  const useTab = tab && (!remembered || tab.issuedAt >= remembered.issuedAt);
  const selected = useTab ? tab : remembered;
  if (selected) removeSession(useTab ? local : temporary);
  return selected;
}

export function persistSession(
  session: Session,
  remember: boolean,
  local: StoragePort,
  temporary: StoragePort,
): boolean {
  const cleared = clearSessions(local, temporary);
  const safeSession: Session = {
    version: 1,
    email: session.email,
    issuedAt: session.issuedAt,
    expiresAt: session.expiresAt,
  };
  try {
    (remember ? local : temporary).setItem(SESSION_KEY, JSON.stringify(safeSession));
    return cleared;
  } catch {
    return false;
  }
}

export function removeMatchingSession(storage: StoragePort, session: Session): void {
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return;
    const saved: unknown = JSON.parse(raw);
    if (
      saved &&
      typeof saved === 'object' &&
      'email' in saved &&
      saved.email === session.email &&
      'issuedAt' in saved &&
      saved.issuedAt === session.issuedAt &&
      'expiresAt' in saved &&
      saved.expiresAt === session.expiresAt
    )
      removeSession(storage);
  } catch {
    return;
  }
}

export function browserStorage(kind: 'localStorage' | 'sessionStorage'): StoragePort {
  return {
    getItem: (key) => window[kind].getItem(key),
    setItem: (key, value) => {
      window[kind].setItem(key, value);
    },
    removeItem: (key) => {
      window[kind].removeItem(key);
    },
  };
}
