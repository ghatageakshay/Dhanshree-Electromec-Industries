import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export function CountUpStat({ target, label, icon: Icon }) {
  const prefersReduced = useReducedMotion();
  const [value, setValue] = useState(prefersReduced ? target : 0);

  useEffect(() => {
    if (target == null) return;
    if (prefersReduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const totalFrames = 24;
    const timer = setInterval(() => {
      frame += 1;
      const next = Math.round((target * frame) / totalFrames);
      setValue(next);
      if (frame >= totalFrames) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [target, prefersReduced]);

  return (
    <div className="hero-stat">
      <Icon aria-hidden="true" />
      <div>
        <strong>{target == null ? '—' : (value ?? 0)}</strong>
        <div>{label}</div>
      </div>
    </div>
  );
}
