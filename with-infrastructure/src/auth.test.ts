import { describe, expect, it } from 'vitest';
import {
  DEMO,
  REMEMBERED_DURATION,
  SESSION_KEY,
  TEMPORARY_DURATION,
  authenticate,
  clearSessions,
  createSession,
  normalizeEmail,
  parseSession,
  persistSession,
  removeMatchingSession,
  restoreSession,
  validateCredentials,
} from './auth';
import type { Session, StoragePort } from './auth';

function memoryStorage(): StoragePort {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

const denied: StoragePort = {
  getItem: () => {
    throw new Error('Storage disabled');
  },
  setItem: () => {
    throw new Error('Storage disabled');
  },
  removeItem: () => {
    throw new Error('Storage disabled');
  },
};

const now = 100_000;

function validSession(): Session {
  return createSession(false, now);
}

describe('проверка введённых данных', () => {
  it('принимает демонстрационную учётную запись', () => {
    expect(validateCredentials(DEMO)).toEqual({});
    expect(authenticate(DEMO)).toBe(true);
  });

  it('нормализует почту, сохраняя значение пароля', () => {
    expect(normalizeEmail('  PINKIE@EXAMPLE.COM  ')).toBe(DEMO.email);
    expect(authenticate({ ...DEMO, email: '  PINKIE@EXAMPLE.COM ' })).toBe(true);
  });

  it.each(['', 'abc', 'a@@b.com', 'a b@example.com', 'a@b', `${'a'.repeat(250)}@b.com`])(
    'отклоняет некорректную почту %s',
    (email) => {
      expect(validateCredentials({ ...DEMO, email }).email).toBeTruthy();
    },
  );

  it.each(['', 'a1', '12345678', 'abcdefgh', 'пароль123', `a1${'x'.repeat(127)}`])(
    'отклоняет пароль неподходящего формата %s',
    (password) => {
      expect(validateCredentials({ ...DEMO, password }).password).toBeTruthy();
    },
  );

  it.each(['abcdefg1', `a1${'x'.repeat(126)}`])('принимает граничную длину пароля', (password) => {
    expect(validateCredentials({ ...DEMO, password }).password).toBeUndefined();
  });

  it('сообщает об обеих ошибках пустой формы', () => {
    const errors = validateCredentials({ email: '', password: '' });
    expect(errors.email).toBeTruthy();
    expect(errors.password).toBeTruthy();
  });

  it.each([
    { ...DEMO, email: 'other@example.com' },
    { ...DEMO, password: 'pinkie2027!' },
    { ...DEMO, password: ' Pinkie2027!' },
    { ...DEMO, password: 'Pinkie2027! ' },
  ])('не принимает другие реквизиты при корректном формате', (credentials) => {
    expect(validateCredentials(credentials)).toEqual({});
    expect(authenticate(credentials)).toBe(false);
  });
});

describe('сроки и проверка структуры сеанса', () => {
  it('выдаёт час для вкладки и семь дней при запоминании', () => {
    expect(createSession(false, now).expiresAt - now).toBe(TEMPORARY_DURATION);
    expect(createSession(true, now).expiresAt - now).toBe(REMEMBERED_DURATION);
  });

  it('восстанавливает действующий сеанс за миллисекунду до истечения', () => {
    const session = validSession();
    expect(
      parseSession(JSON.stringify(session), TEMPORARY_DURATION, session.expiresAt - 1),
    ).toEqual(session);
  });

  it('не восстанавливает сеанс в точный момент истечения', () => {
    const session = validSession();
    expect(parseSession(JSON.stringify(session), TEMPORARY_DURATION, session.expiresAt)).toBeNull();
  });

  it.each([null, '', '{broken', '{}', 'null', '[]', '1', '"text"'])(
    'отклоняет повреждённое хранилище %s',
    (raw) => {
      expect(parseSession(raw, TEMPORARY_DURATION, now)).toBeNull();
    },
  );

  it.each([
    { version: 2 },
    { email: 'other@example.com' },
    { issuedAt: now + 1 },
    { issuedAt: -1 },
    { issuedAt: 1.5 },
    { issuedAt: '1000' },
    { expiresAt: now },
    { expiresAt: now - 1 },
    { expiresAt: now + TEMPORARY_DURATION + 1 },
    { expiresAt: 9_007_199_254_740_992 },
    { expiresAt: '999999999' },
    { expiresAt: null },
    { password: DEMO.password },
    { unexpected: true },
  ])('отклоняет подменённый или неправдоподобный сеанс %j', (change) => {
    expect(
      parseSession(JSON.stringify({ ...validSession(), ...change }), TEMPORARY_DURATION, now),
    ).toBeNull();
  });

  it('не позволяет хранить семидневный сеанс во временном хранилище', () => {
    const session = createSession(true, now);
    expect(parseSession(JSON.stringify(session), TEMPORARY_DURATION, now)).toBeNull();
    expect(parseSession(JSON.stringify(session), REMEMBERED_DURATION, now)).toEqual(session);
  });
});

describe('сохранение и восстановление', () => {
  it.each([true, false])('выбирает нужное хранилище, remember=%s', (remember) => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    const session = createSession(remember, now);
    expect(persistSession(session, remember, local, temporary)).toBe(true);
    expect((remember ? temporary : local).getItem(SESSION_KEY)).toBeNull();
    expect(restoreSession(local, temporary, now)).toEqual(session);
  });

  it('не сохраняет пароль и дополнительные свойства объекта', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    const session = { ...validSession(), password: DEMO.password, unexpected: true };
    persistSession(session, false, local, temporary);
    const raw = temporary.getItem(SESSION_KEY);
    expect(raw).not.toContain('password');
    expect(raw).not.toContain(DEMO.password);
    expect(raw).not.toContain('unexpected');
    expect(JSON.parse(raw ?? '{}')).toEqual(validSession());
  });

  it('переключение на вход в пределах вкладки удаляет сохранённый вход', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    persistSession(createSession(true, now), true, local, temporary);
    persistSession(validSession(), false, local, temporary);
    expect(local.getItem(SESSION_KEY)).toBeNull();
    expect(temporary.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('при двух сеансах восстанавливает более новый и удаляет старый', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    const older = createSession(true, now - 1000);
    const newer = createSession(false, now);
    local.setItem(SESSION_KEY, JSON.stringify(older));
    temporary.setItem(SESSION_KEY, JSON.stringify(newer));
    expect(restoreSession(local, temporary, now)).toEqual(newer);
    expect(local.getItem(SESSION_KEY)).toBeNull();
  });

  it('при равных датах отдаёт приоритет текущей вкладке', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    local.setItem(SESSION_KEY, JSON.stringify(createSession(true, now)));
    temporary.setItem(SESSION_KEY, JSON.stringify(validSession()));
    expect(restoreSession(local, temporary, now)).toEqual(validSession());
  });

  it('удаляет повреждённые записи, не теряя действующий сеанс', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    local.setItem(SESSION_KEY, '{broken');
    temporary.setItem(SESSION_KEY, JSON.stringify(validSession()));
    expect(restoreSession(local, temporary, now)).toEqual(validSession());
    expect(local.getItem(SESSION_KEY)).toBeNull();
  });

  it('удаляет истёкший сеанс', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    const session = validSession();
    temporary.setItem(SESSION_KEY, JSON.stringify(session));
    expect(restoreSession(local, temporary, session.expiresAt)).toBeNull();
    expect(temporary.getItem(SESSION_KEY)).toBeNull();
  });

  it('выход очищает оба хранилища', () => {
    const local = memoryStorage();
    const temporary = memoryStorage();
    local.setItem(SESSION_KEY, 'old');
    temporary.setItem(SESSION_KEY, 'old');
    expect(clearSessions(local, temporary)).toBe(true);
    expect(local.getItem(SESSION_KEY)).toBeNull();
    expect(temporary.getItem(SESSION_KEY)).toBeNull();
  });

  it('не даёт сбою одного хранилища прервать очистку другого', () => {
    const temporary = memoryStorage();
    temporary.setItem(SESSION_KEY, 'old');
    expect(clearSessions(denied, temporary)).toBe(false);
    expect(temporary.getItem(SESSION_KEY)).toBeNull();
  });

  it('читает вкладку при недоступном localStorage', () => {
    const temporary = memoryStorage();
    temporary.setItem(SESSION_KEY, JSON.stringify(validSession()));
    expect(restoreSession(denied, temporary, now)).toEqual(validSession());
  });

  it('возвращает предупреждение, когда хранилище заблокировано', () => {
    expect(persistSession(validSession(), true, denied, denied)).toBe(false);
    expect(restoreSession(denied, denied, now)).toBeNull();
  });

  it('при истечении старого сеанса не удаляет более новый в другой вкладке', () => {
    const local = memoryStorage();
    const newer = createSession(true, now + 1000);
    local.setItem(SESSION_KEY, JSON.stringify(newer));
    removeMatchingSession(local, validSession());
    expect(local.getItem(SESSION_KEY)).toBe(JSON.stringify(newer));
  });

  it('удаляет совпадающий сеанс при истечении срока', () => {
    const local = memoryStorage();
    local.setItem(SESSION_KEY, JSON.stringify(validSession()));
    removeMatchingSession(local, validSession());
    expect(local.getItem(SESSION_KEY)).toBeNull();
  });

  it('игнорирует ошибку очистки истёкшего сеанса', () => {
    expect(() => {
      removeMatchingSession(denied, validSession());
    }).not.toThrow();
  });
});
