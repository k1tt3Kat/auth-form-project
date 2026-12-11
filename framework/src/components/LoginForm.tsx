import { useEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { useAuthStore } from '../store/authStore';
import type { Field } from '../lib/auth';
import { launchConfetti } from '../lib/celebrate';
import { SocialButtons } from './SocialButtons';
import { TextField } from './TextField';

export function LoginForm() {
  const login = useAuthStore((state) => state.login);
  const socialLogin = useAuthStore((state) => state.socialLogin);
  const notice = useAuthStore((state) => state.notice);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (notice) emailRef.current?.focus();
  }, [notice]);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRef.current?.validity.valid || !normalizedEmail) {
      setError({ field: 'email', message: 'Введи почту в формате name@example.com.' });
      emailRef.current?.focus();
      return;
    }
    const bounds = submitRef.current?.getBoundingClientRect();
    const nextError = login(normalizedEmail, password, remember);
    if (nextError) {
      setError(nextError);
      (nextError.field === 'email' ? emailRef : passwordRef).current?.focus();
      return;
    }
    setPassword('');
    if (bounds) launchConfetti(bounds);
  };

  return (
    <>
      <p>Войди, чтобы начать праздник</p>
      <form method="post" aria-label="Вход" noValidate onSubmit={submit}>
        <SocialButtons
          onLogin={(button) => {
            const bounds = button.getBoundingClientRect();
            socialLogin(remember);
            setPassword('');
            launchConfetti(bounds);
          }}
        />
        <TextField
          id="email"
          label="электронная почта"
          value={email}
          inputRef={emailRef}
          onChange={(value) => {
            setEmail(value);
            setError(null);
          }}
          invalid={error?.field === 'email'}
        />
        <TextField
          id="password"
          label="пароль"
          value={password}
          inputRef={passwordRef}
          onChange={(value) => {
            setPassword(value);
            setError(null);
          }}
          invalid={error?.field === 'password'}
        />
        <label>
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(event) => {
              setRemember(event.target.checked);
            }}
          />
          запомнить меня
        </label>
        <button ref={submitRef} type="submit">
          войти
        </button>
        <p
          id="login-message"
          className="party-message"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {error?.message ?? notice}
        </p>
      </form>
    </>
  );
}
