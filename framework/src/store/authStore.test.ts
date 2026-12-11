import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthStore } from './authStore';
import {
  createSession,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  SESSION_KEY,
  saveSession,
  TEMPORARY_DURATION,
} from '../lib/auth';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('Zustand: учебный вход и хранилища', () => {
  it('с неверными данными не создаёт сеанс', () => {
    const store = createAuthStore();
    expect(store.getState().login(DEMO_EMAIL, 'Wrong2027!', false)).not.toBeNull();
    expect(store.getState().session).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('без галочки сохраняет сеанс только во вкладке', () => {
    const store = createAuthStore();
    store.getState().login(DEMO_EMAIL, DEMO_PASSWORD, false);
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('с галочкой сохраняет только в localStorage', () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(createSession(false)));
    const store = createAuthStore();
    store.getState().login(DEMO_EMAIL, DEMO_PASSWORD, true);
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).not.toContain(DEMO_PASSWORD);
  });
  it('запись сеанса исключает посторонние поля объекта во время выполнения', () => {
    const session = {
      ...createSession(true),
      password: DEMO_PASSWORD,
      accessToken: 'unexpected-token',
    };
    expect(saveSession(session, true)).toBe(true);
    expect(localStorage.getItem(SESSION_KEY)).toBe(
      JSON.stringify({
        version: session.version,
        email: session.email,
        issuedAt: session.issuedAt,
        expiresAt: session.expiresAt,
      }),
    );
    expect(localStorage.getItem(SESSION_KEY)).not.toContain(DEMO_PASSWORD);
    expect(localStorage.getItem(SESSION_KEY)).not.toContain('unexpected-token');
  });
  it('восстанавливает сохранённый вход', () => {
    const session = createSession(true);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    const store = createAuthStore();
    store.getState().restore();
    expect(store.getState().session).toEqual(session);
  });
  it('выбирает самый новый сеанс', () => {
    const now = Date.now();
    const newer = createSession(false, now);
    localStorage.setItem(SESSION_KEY, JSON.stringify(createSession(true, now - 100)));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(newer));
    const store = createAuthStore();
    store.getState().restore();
    expect(store.getState().session).toEqual(newer);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('удаляет повреждённый или просроченный сеанс', () => {
    localStorage.setItem(SESSION_KEY, '{bad');
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(createSession(false, Date.now() - TEMPORARY_DURATION - 1)),
    );
    const store = createAuthStore();
    store.getState().restore();
    expect(store.getState().session).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('выходит и очищает оба хранилища', () => {
    const store = createAuthStore();
    store.getState().socialLogin(true);
    sessionStorage.setItem(SESSION_KEY, 'old');
    store.getState().logout();
    expect(store.getState().session).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('завершает действующий сеанс по времени', () => {
    const store = createAuthStore();
    store.getState().socialLogin(false);
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + TEMPORARY_DURATION + 1);
    store.getState().checkExpiration();
    expect(store.getState().session).toBeNull();
    expect(store.getState().notice).toContain('истекло');
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    now.mockRestore();
  });
  it('истечение прежнего сеанса не удаляет более новый вход другой вкладки', () => {
    const store = createAuthStore();
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    store.getState().socialLogin(false);
    const newer = createSession(true, now + 1000);
    localStorage.setItem(SESSION_KEY, JSON.stringify(newer));
    vi.spyOn(Date, 'now').mockReturnValue(now + TEMPORARY_DURATION + 1);
    store.getState().checkExpiration();
    expect(store.getState().session).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBe(JSON.stringify(newer));
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('продолжает вход в памяти при запрете хранилища', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    const store = createAuthStore();
    store.getState().login(DEMO_EMAIL, DEMO_PASSWORD, true);
    expect(store.getState().session?.email).toBe(DEMO_EMAIL);
    expect(store.getState().notice).toContain('не смог сохранить');
  });
  it('обрабатывает запрет чтения и удаления хранилища', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    const store = createAuthStore();
    store.getState().restore();
    expect(store.getState().session).toBeNull();
    store.getState().logout();
    expect(store.getState().notice).toContain('не смог очистить');
  });
});
