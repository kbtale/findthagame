import { Suspense, useCallback, useRef, useState, type ReactNode } from 'react';
import type { LottieHandle } from 'lottie-react';
import { LazyLottie } from '@/components/LazyLottie';

const COOLDOWN_MS = 10_000;

type EasterEggState =
  | { kind: 'idle' }
  | { kind: 'playing'; data: Record<string, unknown>; direction: 'forward' | 'reverse' };

const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export interface UseEasterEggCatResult {
  triggerCat: (assetPath: string) => void;
  overlay: ReactNode;
}

export const useEasterEggCat = (): UseEasterEggCatResult => {
  const [state, setState] = useState<EasterEggState>({ kind: 'idle' });
  const lastTriggeredRef = useRef(0);
  const lottieRef = useRef<LottieHandle | null>(null);

  const triggerCat = useCallback((assetPath: string) => {
    const now = Date.now();
    if (now - lastTriggeredRef.current <= COOLDOWN_MS) {
      return;
    }
    lastTriggeredRef.current = now;

    void fetch(assetPath)
      .then(async (response) => {
        if (!response.ok) {
          return;
        }
        const parsed: unknown = await response.json();
        if (isJsonObject(parsed)) {
          setState({ kind: 'playing', data: parsed, direction: 'forward' });
        }
      })
      .catch(() => undefined);
  }, []);

  const handleComplete = useCallback(() => {
    setState((current) => {
      if (current.kind !== 'playing') {
        return current;
      }
      if (current.direction === 'forward') {
        lottieRef.current?.setDirection('reverse');
        lottieRef.current?.play();
        return { ...current, direction: 'reverse' };
      }
      return { kind: 'idle' };
    });
  }, []);

  const overlay =
    state.kind === 'playing' ? (
      <Suspense fallback={null}>
        <div className="fixed bottom-0 right-4 z-50">
          <LazyLottie
            lottieRef={lottieRef}
            src={state.data}
            loop={false}
            autoplay
            subscriptions={{ complete: handleComplete }}
            className="w-48 h-48"
          />
        </div>
      </Suspense>
    ) : null;

  return { triggerCat, overlay };
};
