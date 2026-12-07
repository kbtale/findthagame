import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Progress } from './ui/progress';

const LOADING_KEYS = Array.from({ length: 20 }, (_, i) => `searchLoading.${i}`);

export const SearchLoading = (): ReactNode => {
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const duration = 15_000;
    const startTime = Date.now();
    let frameId = 0;

    const animateProgress = () => {
      const elapsed = Date.now() - startTime;
      const rawProgress = elapsed / duration;
      const easedProgress = 1 - Math.pow(1 - rawProgress, 3);
      const newProgress = Math.min(easedProgress * 95, 95);
      setProgress(newProgress);

      if (newProgress < 95) {
        frameId = requestAnimationFrame(animateProgress);
      }
    };

    frameId = requestAnimationFrame(animateProgress);

    const messageInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_KEYS.length);
    }, 3000);

    return () => {
      cancelAnimationFrame(frameId);
      clearInterval(messageInterval);
    };
  }, []);

  const currentKey = LOADING_KEYS[messageIndex] ?? 'searchLoading.0';

  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      <div className="w-full max-w-md space-y-6">
        <p className="text-lg font-base text-text animate-pulse min-h-[2rem]">{t(currentKey)}</p>
        <Progress value={progress} />
      </div>
    </div>
  );
};
