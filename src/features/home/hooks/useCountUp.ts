import { useEffect, useState } from 'react';

export function useCountUp(targetValue: number, durationMs = 480): number {
  const [displayValue, setDisplayValue] = useState(targetValue);

  useEffect(() => {
    const safeTarget = Number.isFinite(targetValue) ? targetValue : 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || durationMs <= 0) {
      setDisplayValue(safeTarget);
      return;
    }

    let frameId = 0;
    const startVal = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startVal + (safeTarget - startVal) * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [targetValue, durationMs]);

  return displayValue;
}
