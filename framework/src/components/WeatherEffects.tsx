import { useState } from 'react';
import type { CSSProperties } from 'react';
interface WeatherEffectsProps {
  snowEnabled: boolean;
}
type SnowStyle = CSSProperties & { '--drift': string };
function makeSnow(): SnowStyle[] {
  const random = (min: number, max: number) => Math.random() * (max - min) + min;
  return Array.from({ length: window.innerWidth < 700 ? 90 : 140 }, () => {
    const size = random(2, 7);
    const duration = random(5, 14);
    return {
      left: `${random(0, 100)}%`,
      width: size,
      height: size,
      opacity: random(0.35, 0.95),
      animationDuration: `${duration}s`,
      animationDelay: `${-random(0, duration)}s`,
      '--drift': `${random(-70, 70)}px`,
    };
  });
}
export function WeatherEffects({ snowEnabled }: WeatherEffectsProps) {
  const [flakes] = useState(makeSnow);
  return (
    <>
      <div id="snow" aria-hidden="true" hidden={!snowEnabled}>
        {flakes.map((style, index) => (
          <span className="snowflake" style={style} key={index} />
        ))}
      </div>
      <div id="confetti" aria-hidden="true" />
      <div className="rhinestones" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
    </>
  );
}
