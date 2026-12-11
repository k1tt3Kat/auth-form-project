const random = (min: number, max: number): number => Math.random() * (max - min) + min;

export function initializeEffects(
  snow: HTMLElement,
  confetti: HTMLElement,
  snowButton: HTMLButtonElement,
): (bounds: DOMRect) => void {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set<Animation>();
  let snowEnabled = !preference.matches;
  const flakes = document.createDocumentFragment();
  const count = window.innerWidth < 700 ? 90 : 140;

  for (let i = 0; i < count; i++) {
    const flake = document.createElement('span');
    const size = random(2, 7);
    const duration = random(5, 14);
    flake.className = 'snowflake';
    flake.style.left = `${random(0, 100)}%`;
    flake.style.width = `${size}px`;
    flake.style.height = `${size}px`;
    flake.style.opacity = String(random(0.35, 0.95));
    flake.style.animationDuration = `${duration}s`;
    flake.style.animationDelay = `${-random(0, duration)}s`;
    flake.style.setProperty('--drift', `${random(-70, 70)}px`);
    flakes.append(flake);
  }
  snow.replaceChildren(flakes);

  function updateSnow(): void {
    snow.hidden = !snowEnabled;
    snowButton.textContent = snowEnabled ? 'Снег: вкл.' : 'Снег: выкл.';
    snowButton.setAttribute('aria-pressed', String(snowEnabled));
  }

  snowButton.addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    updateSnow();
  });

  preference.addEventListener('change', () => {
    snowEnabled = !preference.matches;
    updateSnow();
    if (preference.matches) for (const animation of active) animation.cancel();
  });
  updateSnow();

  return (bounds: DOMRect): void => {
    if (preference.matches) return;
    const originX = bounds.left + bounds.width / 2;
    const originY = bounds.top + bounds.height / 2;
    const colors = ['#ff4fa3', '#ffd166', '#a9eaff', '#ffffff', '#c89bff', '#94f0d0'];
    const pieces = Math.min(100, 250 - active.size);
    for (let i = 0; i < pieces; i++) {
      const piece = document.createElement('span');
      const spread = random(-350, 350);
      const rotation = random(-720, 720);
      piece.className = 'confetti-piece';
      piece.style.left = `${originX}px`;
      piece.style.top = `${originY}px`;
      piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)] ?? '#ffffff';
      piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      confetti.append(piece);
      const animation = piece.animate(
        [
          { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
          {
            transform: `translate(${spread * 0.6}px, ${-random(100, 300)}px) rotate(${rotation / 2}deg)`,
            opacity: 1,
            offset: 0.4,
          },
          {
            transform: `translate(${spread}px, ${window.innerHeight - originY + 40}px) rotate(${rotation}deg)`,
            opacity: 0,
          },
        ],
        { duration: random(1400, 2300), easing: 'linear', fill: 'forwards' },
      );
      active.add(animation);
      const cleanup = (): void => {
        piece.remove();
        active.delete(animation);
      };
      void animation.finished.then(cleanup, cleanup);
    }
  };
}
