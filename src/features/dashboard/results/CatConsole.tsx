import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Cat, Heart } from 'lucide-react';
import { LazyLottie } from '@/components/LazyLottie';

const CATS = [
  { src: '/cats/WelcomeCat1.json', scale: 1.25 },
  { src: '/cats/WelcomeCat2.json', scale: 1.25 },
  { src: '/cats/WelcomeCat3.json', scale: 1.25 },
  { src: '/cats/WelcomeCat4.json', scale: 1 },
  { src: '/cats/WelcomeCat5.json', scale: 1.25 },
];

const CAT_LINES = ['results.purr', 'results.keyboard', 'results.nineLives'];

export const CatConsole = (): ReactNode => {
  const { t } = useTranslation();
  const [start] = useState(() => Math.floor(Math.random() * CATS.length));
  const [pets, setPets] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const cat = CATS[(start + pets) % CATS.length];
  const line = CAT_LINES[(pets - 1) % CAT_LINES.length];

  useEffect(() => {
    if (pets === 0) return;
    const timer = window.setTimeout(() => setSpeaking(false), 3000);
    return () => window.clearTimeout(timer);
  }, [pets]);

  return (
    <div className="relative w-64 max-w-full sm:w-[clamp(16rem,36vh,20rem)]">
      <button
        type="button"
        aria-label={t('results.petCat')}
        title={t('results.petCat')}
        onClick={() => {
          setPets((count) => count + 1);
          setSpeaking(true);
        }}
        className="relative block w-full cursor-pointer rounded-base focus-visible:outline-2 focus-visible:outline-offset-4 motion-safe:-rotate-3 motion-safe:transition-transform motion-safe:hover:rotate-0 motion-safe:active:scale-95"
      >
        <img alt="" src="/img/handheld.svg" width="380" height="160" className="w-full" />
        <span
          aria-hidden="true"
          className="absolute left-[30%] top-[20%] grid h-[53%] w-[40%] place-items-center overflow-hidden"
        >
          <Cat className="hidden size-12 fill-white text-black motion-reduce:block" />
          <Suspense fallback={<Cat className="size-10 motion-reduce:hidden" />}>
            {cat !== undefined && (
              <LazyLottie
                src={cat.src}
                loop
                autoplay
                className="absolute h-full w-full motion-reduce:hidden"
                style={{ scale: cat.scale }}
              />
            )}
          </Suspense>
        </span>
      </button>
      <div role="status" className="pointer-events-none absolute inset-x-0 -top-7 flex justify-center">
        {speaking && line !== undefined && (
          <span key={pets} className="flex items-center gap-2 rounded-base border-2 border-border bg-secondary-background px-3 py-1 text-sm shadow-shadow motion-safe:animate-in motion-safe:zoom-in-75">
            <Heart className="size-4 shrink-0 fill-pink-400" />
            {t(line)}
          </span>
        )}
      </div>
    </div>
  );
};
