import { describe, expect, it } from 'vitest';
import {
  createSession,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  parseSession,
  REMEMBERED_DURATION,
  TEMPORARY_DURATION,
  validateLogin,
} from './auth';

describe('проверка входа', () => {
  it('принимает корректные данные с нормализацией почты', () => {
    expect(validateLogin('  PINKIE@example.com ', DEMO_PASSWORD)).toBeNull();
  });
  it.each(['', 'pinkie', 'pinkie@', '@example.com', 'a b@example.com'])(
    'отклоняет почту %s',
    (email) => {
      expect(validateLogin(email, DEMO_PASSWORD)?.field).toBe('email');
    },
  );
  it.each(['', 'Pinkie!', '12345678', 'abcdefgh', 'Пинки2027!', 'a1' + 'x'.repeat(127)])(
    'отклоняет формат пароля %s',
    (password) => {
      expect(validateLogin(DEMO_EMAIL, password)?.message).toContain('от 8 до 128');
    },
  );
  it('отклоняет неверные данные допустимого формата', () => {
    expect(validateLogin('other@example.com', DEMO_PASSWORD)?.message).toContain('Неверная');
    expect(validateLogin(DEMO_EMAIL, 'Wrong2027!')?.message).toContain('Неверная');
  });
  it('сохраняет регистр пароля', () => {
    expect(validateLogin(DEMO_EMAIL, 'pinkie2027!')).not.toBeNull();
  });
});

describe('формат учебного сеанса', () => {
  const now = 1000000000;
  it('создаёт сеансы на час и семь дней', () => {
    expect(createSession(false, now).expiresAt - now).toBe(TEMPORARY_DURATION);
    expect(createSession(true, now).expiresAt - now).toBe(REMEMBERED_DURATION);
  });
  it('восстанавливает действующий сеанс', () => {
    const session = createSession(false, now);
    expect(parseSession(JSON.stringify(session), TEMPORARY_DURATION, now + 1)).toEqual(session);
  });
  it('не хранит пароль и другие поля', () => {
    expect(Object.keys(createSession(true, now)).sort()).toEqual([
      'email',
      'expiresAt',
      'issuedAt',
      'version',
    ]);
  });
  it.each(['', 'undefined', '{bad', 'null', '[]', '1'])(
    'отклоняет повреждённые данные %s',
    (raw) => {
      expect(parseSession(raw, TEMPORARY_DURATION, now)).toBeNull();
    },
  );
  it('отклоняет просроченный сеанс', () => {
    expect(
      parseSession(
        JSON.stringify(createSession(false, now)),
        TEMPORARY_DURATION,
        now + TEMPORARY_DURATION,
      ),
    ).toBeNull();
  });
  it.each([
    { version: 2 },
    { email: 'other@example.com' },
    { issuedAt: now + 1 },
    { issuedAt: -1 },
    { issuedAt: 1.2 },
    { expiresAt: now },
    { expiresAt: now + TEMPORARY_DURATION + 1 },
    { password: DEMO_PASSWORD },
  ])('отклоняет недопустимое поле %j', (override) => {
    expect(
      parseSession(
        JSON.stringify({ ...createSession(false, now), ...override }),
        TEMPORARY_DURATION,
        now,
      ),
    ).toBeNull();
  });
});
