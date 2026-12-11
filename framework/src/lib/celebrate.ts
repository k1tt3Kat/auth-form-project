interface Origin {
  left: number;
  top: number;
  width: number;
  height: number;
}
const active = new Set<Animation>();

export function cancelConfetti(): void {
  for (const animation of active) animation.cancel();
}

export function launchConfetti(bounds: Origin): void {
  const container = document.getElementById('confetti');
  if (
    !container ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    typeof Element.prototype.animate !== 'function'
  )
    return;
  const random = (min: number, max: number) => Math.random() * (max - min) + min;
  const originX = bounds.left + bounds.width / 2;
  const originY = bounds.top + bounds.height / 2;
  const colors = ['#ff4fa3', '#ffd166', '#a9eaff', '#ffffff', '#c89bff', '#94f0d0'];
  const count = Math.min(100, 250 - active.size);
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    const spread = random(-350, 350);
    const rotation = random(-720, 720);
    piece.className = 'confetti-piece';
    piece.style.left = `${originX}px`;
    piece.style.top = `${originY}px`;
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)] ?? '#ffffff';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    container.append(piece);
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
    const cleanup = () => {
      piece.remove();
      active.delete(animation);
    };
    void animation.finished.then(cleanup, cleanup);
  }
}
