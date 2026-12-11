import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import {
  createSession,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  SESSION_KEY,
  TEMPORARY_DURATION,
} from './lib/auth';
import { useAuthStore } from './store/authStore';

function mediaQuery(matches: boolean): MediaQueryList {
  return {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  } as unknown as MediaQueryList;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.setState({ session: null, notice: '' });
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(true));
});

async function fillValidLogin(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('электронная почта'), DEMO_EMAIL);
  await user.type(screen.getByLabelText('пароль'), DEMO_PASSWORD);
}

describe('форма и профиль', () => {
  it('показывает форму с доступными подписями и единственной кнопкой снега', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Привет!' })).toBeVisible();
    expect(screen.getByRole('form', { name: 'Вход' })).toBeVisible();
    expect(screen.getByLabelText('электронная почта')).toHaveAttribute('autocomplete', 'username');
    expect(screen.getByLabelText('пароль')).toHaveAttribute('type', 'password');
    expect(screen.getAllByRole('button', { name: /Снег/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /хлопушка/i })).not.toBeInTheDocument();
  });
  it('отклоняет пустую форму, сообщает причину и переводит фокус', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(screen.getByRole('status')).toHaveTextContent('Введи почту');
    expect(screen.getByLabelText('электронная почта')).toHaveFocus();
    expect(screen.getByLabelText('электронная почта')).toHaveAttribute('aria-invalid', 'true');
  });
  it('проверяет формат пароля и снимает ошибку при исправлении', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('электронная почта'), DEMO_EMAIL);
    await user.type(screen.getByLabelText('пароль'), '123');
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(screen.getByRole('status')).toHaveTextContent('от 8 до 128');
    expect(screen.getByLabelText('пароль')).toHaveFocus();
    await user.type(screen.getByLabelText('пароль'), 'A');
    expect(screen.getByLabelText('пароль')).not.toHaveAttribute('aria-invalid');
  });
  it('отклоняет неверные данные допустимого формата', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('электронная почта'), DEMO_EMAIL);
    await user.type(screen.getByLabelText('пароль'), 'Wrong2027!');
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(screen.getByRole('status')).toHaveTextContent('Неверная почта или пароль');
    expect(screen.queryByRole('region', { name: 'Твой профиль' })).not.toBeInTheDocument();
  });
  it('входит с клавиатуры, показывает профиль, выходит и возвращает фокус', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillValidLogin(user);
    await user.keyboard('{Enter}');
    expect(screen.getByRole('region', { name: 'Твой профиль' })).toBeVisible();
    expect(screen.getByText(DEMO_EMAIL)).toBeVisible();
    expect(screen.queryByRole('form', { name: 'Вход' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Выйти' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Выйти' }));
    expect(screen.getByRole('form', { name: 'Вход' })).toBeVisible();
    expect(screen.getByLabelText('пароль')).toHaveValue('');
    expect(screen.getByLabelText('электронная почта')).toHaveFocus();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('галочка сохраняет вход на семь дней и восстановление скрывает форму', async () => {
    const user = userEvent.setup();
    const page = render(<App />);
    await fillValidLogin(user);
    await user.click(screen.getByLabelText('запомнить меня'));
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(localStorage.getItem(SESSION_KEY)).not.toContain(DEMO_PASSWORD);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    page.unmount();
    useAuthStore.setState({ session: null });
    render(<App />);
    expect(screen.getByRole('region', { name: 'Твой профиль' })).toBeVisible();
  });
  it.each(['VK · демо', 'Telegram · демо'])(
    'учебная кнопка %s входит в демонстрационный профиль',
    async (name) => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('button', { name }));
      expect(screen.getByText(DEMO_EMAIL)).toBeVisible();
    },
  );
  it('предупреждает о запрете сохранения, сохраняя вход в памяти', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    const user = userEvent.setup();
    render(<App />);
    await fillValidLogin(user);
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(screen.getByRole('region', { name: 'Твой профиль' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('не смог сохранить');
  });
  it('завершает просроченный сеанс при возвращении во вкладку', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(createSession(true)));
    render(<App />);
    const expiresAt = useAuthStore.getState().session?.expiresAt;
    expect(expiresAt).toBeDefined();
    vi.spyOn(Date, 'now').mockReturnValue((expiresAt ?? 0) + 1);
    fireEvent.focus(window);
    expect(screen.getByRole('form', { name: 'Вход' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('истекло');
  });
  it('завершает сеанс по таймеру без действий пользователя', () => {
    vi.useFakeTimers();
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(createSession(false)));
      render(<App />);
      expect(screen.getByRole('region', { name: 'Твой профиль' })).toBeVisible();
      act(() => {
        vi.advanceTimersByTime(TEMPORARY_DURATION + 1);
      });
      expect(screen.getByRole('form', { name: 'Вход' })).toBeVisible();
      expect(screen.getByRole('status')).toHaveTextContent('истекло');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('снег и конфетти', () => {
  it('уменьшенное движение выключает снег по умолчанию, переключатель доступен', async () => {
    const user = userEvent.setup();
    render(<App />);
    const snow = document.getElementById('snow');
    expect(snow).toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: 'Снег: выкл.' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await user.click(screen.getByRole('button', { name: 'Снег: выкл.' }));
    expect(snow).not.toHaveAttribute('hidden');
    expect(screen.getByRole('button', { name: 'Снег: вкл.' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('при уменьшенном движении успешный вход работает без конфетти', async () => {
    const animate = vi.fn();
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
    const user = userEvent.setup();
    render(<App />);
    await fillValidLogin(user);
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(screen.getByRole('region', { name: 'Твой профиль' })).toBeVisible();
    expect(animate).not.toHaveBeenCalled();
  });
  it('взрывает конфетти только при успешном входе и удаляет частицы', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
    const animate = vi.fn(() => ({ finished: Promise.resolve(), cancel: vi.fn() }));
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(animate).not.toHaveBeenCalled();
    await fillValidLogin(user);
    await user.click(screen.getByRole('button', { name: 'войти' }));
    expect(animate).toHaveBeenCalledTimes(100);
    await waitFor(() => {
      expect(document.querySelectorAll('.confetti-piece')).toHaveLength(0);
    });
  });
});
