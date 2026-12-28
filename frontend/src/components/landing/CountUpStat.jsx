import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export function CountUpStat({ target, label, suffix = '', icon: Icon, iconColor = 'text-bright-yellow' }) {
  const prefersReduced = useReducedMotion();
  const [value, setValue] = useState(prefersReduced ? target : 0);

  useEffect(() => {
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
    <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-3 sm:px-5 py-3.5 text-center shadow-lg">
      <div className="flex items-center justify-center gap-2">
        {Icon && <Icon className={`w-5 h-5 ${iconColor}`} />}
        <span className="text-2xl sm:text-3xl font-heading font-extrabold text-white">
          {value}
          {suffix}
        </span>
      </div>
      <div className="text-xs sm:text-sm font-semibold text-slate-200 mt-1">{label}</div>
    </div>
  );
}
