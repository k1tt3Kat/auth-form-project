import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
export function Welcome() {
  const session = useAuthStore((state) => state.session);
  const notice = useAuthStore((state) => state.notice);
  const logout = useAuthStore((state) => state.logout);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus();
  }, []);
  return (
    <section id="welcome-screen" className="welcome-screen" aria-label="Твой профиль">
      <p>Ты вошла! С праздником ♡</p>
      <p id="profile-email">{session?.email}</p>
      {notice && (
        <p className="party-message" role="status">
          {notice}
        </p>
      )}
      <button ref={button} id="logout-button" type="button" onClick={logout}>
        Выйти
      </button>
    </section>
  );
}
