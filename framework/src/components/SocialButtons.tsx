interface SocialButtonsProps {
  onLogin: (button: HTMLButtonElement) => void;
}
export function SocialButtons({ onLogin }: SocialButtonsProps) {
  return (
    <div className="social-login" role="group" aria-label="Учебный вход через соцсети">
      {['VK', 'Telegram'].map((provider) => (
        <button
          key={provider}
          type="button"
          onClick={(event) => {
            onLogin(event.currentTarget);
          }}
        >
          {provider} · демо
        </button>
      ))}
    </div>
  );
}
