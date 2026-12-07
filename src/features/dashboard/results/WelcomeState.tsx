import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LazyLottie } from '@/components/LazyLottie';
import { DescribeGame } from '@/features/dashboard/DescribeGame';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';

const WELCOME_CATS = [
  '/cats/WelcomeCat1.json',
  '/cats/WelcomeCat2.json',
  '/cats/WelcomeCat3.json',
  '/cats/WelcomeCat4.json',
  '/cats/WelcomeCat5.json',
] as const;

const pickRandomCatPath = (): string =>
  WELCOME_CATS[Math.floor(Math.random() * WELCOME_CATS.length)] ?? WELCOME_CATS[0];

const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

interface WelcomeStateProps {
  describeHandler?: ((result: FiltersResponse) => void) | null | undefined;
  onSearchFilters?: ((filters: SearchFilters, search: string) => void) | undefined;
}

export const WelcomeState = ({
  describeHandler,
  onSearchFilters,
}: WelcomeStateProps): ReactNode => {
  const { t } = useTranslation();
  const [catPath] = useState(pickRandomCatPath);
  const [animationData, setAnimationData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let active = true;
    void fetch(catPath)
      .then(async (response) => {
        if (!response.ok) return;
        const parsed: unknown = await response.json();
        if (active && isJsonObject(parsed)) {
          setAnimationData(parsed);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [catPath]);

  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      <Suspense fallback={<div className="w-48 h-48" />}>
        {animationData !== null && (
          <LazyLottie src={animationData} loop autoplay className="w-48 h-48 mb-[-1rem]" />
        )}
      </Suspense>
      <div className="max-w-lg space-y-4">
        <h2 className="text-2xl font-heading">{t('results.welcomeTitle')}</h2>
        <p className="text-sm font-base">{t('results.welcomeFilters')}</p>
        <p className="text-sm font-base">{t('results.welcomeSearch')}</p>
        <p className="text-sm font-base md:hidden text-muted-foreground">
          {t('dashboard.optionalFieldsHint')}
        </p>
      </div>

      {describeHandler !== null && describeHandler !== undefined && (
        <div className="mt-8 flex w-full justify-center">
          <DescribeGame onDescribed={describeHandler} onSearch={onSearchFilters} />
        </div>
      )}
    </div>
  );
};
