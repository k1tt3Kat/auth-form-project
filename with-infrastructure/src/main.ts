import './styles.css';
import {
  DEMO,
  authenticate,
  browserStorage,
  clearSessions,
  createSession,
  normalizeEmail,
  persistSession,
  removeMatchingSession,
  restoreSession,
  validateCredentials,
} from './auth';
import type { Session } from './auth';
import { initializeEffects } from './effects';

function requiredElement<T extends Element>(selector: string, type: { new (): T }): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`Не найден элемент ${selector}`);
  return element;
}

const form = requiredElement('form', HTMLFormElement);
const emailInput = requiredElement('#email', HTMLInputElement);
const passwordInput = requiredElement('#password', HTMLInputElement);
const rememberInput = requiredElement('input[name="remember"]', HTMLInputElement);
const loginMessage = requiredElement('#login-message', HTMLElement);
const intro = requiredElement('#login-intro', HTMLElement);
const welcomeScreen = requiredElement('#welcome-screen', HTMLElement);
const profileEmail = requiredElement('#profile-email', HTMLElement);
const sessionNotice = requiredElement('#session-notice', HTMLElement);
const logoutButton = requiredElement('#logout-button', HTMLButtonElement);
const loginButton = requiredElement('button[type="submit"]', HTMLButtonElement);
const launchConfetti = initializeEffects(
  requiredElement('#snow', HTMLElement),
  requiredElement('#confetti', HTMLElement),
  requiredElement('#snow-button', HTMLButtonElement),
);
const local = browserStorage('localStorage');
const temporary = browserStorage('sessionStorage');
let currentSession: Session | null = null;
let expirationTimer: number | undefined;
form.noValidate = true;

function clearErrors(): void {
  emailInput.removeAttribute('aria-invalid');
  passwordInput.removeAttribute('aria-invalid');
  loginMessage.textContent = '';
}

function showLogin(message = ''): void {
  currentSession = null;
  window.clearTimeout(expirationTimer);
  welcomeScreen.hidden = true;
  form.hidden = false;
  intro.hidden = false;
  passwordInput.value = '';
  rememberInput.checked = false;
  sessionNotice.textContent = '';
  clearErrors();
  loginMessage.textContent = message;
  emailInput.focus();
}

function checkExpiration(): void {
  if (currentSession && currentSession.expiresAt <= Date.now()) {
    removeMatchingSession(local, currentSession);
    removeMatchingSession(temporary, currentSession);
    showLogin('Время входа истекло. Войди ещё раз ♡');
  }
}

function scheduleExpiration(): void {
  window.clearTimeout(expirationTimer);
  if (!currentSession) return;
  const remaining = currentSession.expiresAt - Date.now();
  if (remaining <= 0) {
    checkExpiration();
    return;
  }
  expirationTimer = window.setTimeout(() => {
    checkExpiration();
    scheduleExpiration();
  }, remaining);
}

function showWelcome(session: Session, notice = '', moveFocus = false): void {
  currentSession = session;
  emailInput.value = session.email;
  passwordInput.value = '';
  profileEmail.textContent = session.email;
  sessionNotice.textContent = notice;
  clearErrors();
  form.hidden = true;
  intro.hidden = true;
  welcomeScreen.hidden = false;
  scheduleExpiration();
  if (moveFocus) logoutButton.focus();
}

function startSession(bounds: DOMRect): void {
  const session = createSession(rememberInput.checked);
  const saved = persistSession(session, rememberInput.checked, local, temporary);
  showWelcome(
    session,
    saved
      ? ''
      : 'Ты вошла. Браузер не смог сохранить вход: после обновления страницы войди ещё раз.',
    true,
  );
  launchConfetti(bounds);
}

function showError(message: string, field: HTMLInputElement): void {
  loginMessage.textContent = message;
  field.setAttribute('aria-invalid', 'true');
  field.focus();
}

for (const field of [emailInput, passwordInput]) {
  field.setAttribute('aria-describedby', loginMessage.id);
  field.addEventListener('input', () => {
    field.removeAttribute('aria-invalid');
    loginMessage.textContent = '';
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearErrors();
  const credentials = { email: normalizeEmail(emailInput.value), password: passwordInput.value };
  emailInput.value = credentials.email;
  const errors = validateCredentials(credentials);
  if (errors.email || !emailInput.validity.valid) {
    showError(errors.email ?? 'Введи почту в формате name@example.com.', emailInput);
    return;
  }
  if (errors.password) {
    showError(errors.password, passwordInput);
    return;
  }
  if (!authenticate(credentials)) {
    showError('Неверная почта или пароль. Попробуй ещё раз.', passwordInput);
    return;
  }
  startSession(loginButton.getBoundingClientRect());
});

for (const button of form.querySelectorAll<HTMLButtonElement>('[data-provider]')) {
  button.addEventListener('click', () => {
    emailInput.value = DEMO.email;
    startSession(button.getBoundingClientRect());
  });
}

logoutButton.addEventListener('click', () => {
  const cleared = clearSessions(local, temporary);
  showLogin(
    cleared
      ? 'Ты вышла. До скорой встречи ♡'
      : 'Ты вышла. Браузер не смог очистить сохранённый вход.',
  );
});

window.addEventListener('focus', checkExpiration);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkExpiration();
});
const restored = restoreSession(local, temporary);
if (restored) showWelcome(restored);
