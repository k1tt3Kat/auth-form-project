import { create } from 'zustand';
import {
  clearSessions,
  createSession,
  restoreSession,
  removeMatchingSession,
  saveSession,
  validateLogin,
} from '../lib/auth';
import type { LoginError, Session } from '../lib/auth';

interface AuthState {
  session: Session | null;
  notice: string;
  restore: () => void;
  login: (email: string, password: string, remember: boolean) => LoginError | null;
  socialLogin: (remember: boolean) => void;
  logout: () => void;
  checkExpiration: () => void;
}

export const createAuthStore = () =>
  create<AuthState>()((set, get) => {
    const start = (remember: boolean) => {
      const session = createSession(remember);
      const saved = saveSession(session, remember);
      set({
        session,
        notice: saved
          ? ''
          : 'Браузер не смог сохранить вход. После обновления страницы войди ещё раз.',
      });
    };
    return {
      session: null,
      notice: '',
      restore: () => {
        set({ session: restoreSession(), notice: '' });
      },
      login: (email, password, remember) => {
        const error = validateLogin(email, password);
        if (!error) start(remember);
        return error;
      },
      socialLogin: (remember) => {
        start(remember);
      },
      logout: () => {
        const cleared = clearSessions();
        set({
          session: null,
          notice: cleared
            ? 'Ты вышла. До скорой встречи ♡'
            : 'Ты вышла. Браузер не смог очистить сохранённый вход.',
        });
      },
      checkExpiration: () => {
        const session = get().session;
        if (session && session.expiresAt <= Date.now()) {
          removeMatchingSession(session);
          set({ session: null, notice: 'Время входа истекло. Войди ещё раз ♡' });
        }
      },
    };
  });

export const useAuthStore = createAuthStore();
