import { useEffect, useState } from 'react';

const LOADING_DURATION_MS = 15_000;

export const useTopProgress = (isLoading: boolean): number => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let animationFrameId = 0;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    if (isLoading) {
      const startTime = Date.now();
      const animate = () => {
        const raw = (Date.now() - startTime) / LOADING_DURATION_MS;
        const eased = 1 - Math.pow(1 - raw, 3);
        const nextValue = Math.min(eased * 95, 95);
        setProgress(nextValue);

        if (nextValue < 95) {
          animationFrameId = requestAnimationFrame(animate);
        }
      };

      animationFrameId = requestAnimationFrame(animate);
    } else {
      finishTimer = setTimeout(() => {
        setProgress((prev) => {
          if (prev > 0 && prev < 100) {
            resetTimer = setTimeout(() => setProgress(0), 300);
            return 100;
          }
          return 0;
        });
      }, 0);
    }

    return () => {
      if (animationFrameId !== 0) cancelAnimationFrame(animationFrameId);
      if (finishTimer !== undefined) clearTimeout(finishTimer);
      if (resetTimer !== undefined) clearTimeout(resetTimer);
    };
  }, [isLoading]);

  return progress;
};
