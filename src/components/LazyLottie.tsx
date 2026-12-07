import { lazy } from 'react';

export const LazyLottie = lazy(async () => {
  const mod = await import('lottie-react');
  return { default: mod.Lottie };
});
