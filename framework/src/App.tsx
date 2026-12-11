import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { LoginForm } from './components/LoginForm';
import { Welcome } from './components/Welcome';
import { WeatherEffects } from './components/WeatherEffects';
import { cancelConfetti } from './lib/celebrate';
import { useAuthStore } from './store/authStore';

export default function App() {
  const session = useAuthStore((state) => state.session);
  const restore = useAuthStore((state) => state.restore);
  const checkExpiration = useAuthStore((state) => state.checkExpiration);
  const [snowEnabled, setSnowEnabled] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    restore();
    window.addEventListener('focus', checkExpiration);
    const onVisibility = () => {
      if (!document.hidden) checkExpiration();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', checkExpiration);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [restore, checkExpiration]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(checkExpiration, Math.max(0, session.expiresAt - Date.now()));
    return () => {
      window.clearTimeout(timer);
    };
  }, [session, checkExpiration]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setSnowEnabled(!preference.matches);
      if (preference.matches) cancelConfetti();
    };
    preference.addEventListener('change', update);
    return () => {
      preference.removeEventListener('change', update);
      cancelConfetti();
    };
  }, []);

  return (
    <>
      <WeatherEffects snowEnabled={snowEnabled} />
      <Layout
        controls={
          <button
            type="button"
            id="snow-button"
            aria-pressed={snowEnabled}
            onClick={() => {
              setSnowEnabled((enabled) => !enabled);
            }}
          >
            Снег: {snowEnabled ? 'вкл.' : 'выкл.'}
          </button>
        }
      >
        {session ? <Welcome /> : <LoginForm />}
      </Layout>
    </>
  );
}
