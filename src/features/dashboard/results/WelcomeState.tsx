import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DescribeGame, RefineSearch } from '@/features/dashboard/DescribeGame';
import { CatConsole } from '@/features/dashboard/results/CatConsole';
import { Snippets } from '@/features/community/Board';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';

interface WelcomeStateProps {
  hasSearched: boolean;
  describeHandler?: ((result: FiltersResponse) => void) | null | undefined;
  onSearchFilters?: ((filters: SearchFilters, search: string) => void) | undefined;
}

export const WelcomeState = ({
  hasSearched,
  describeHandler,
  onSearchFilters,
}: WelcomeStateProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center pt-2 text-center sm:pt-[clamp(0.5rem,20vh-10rem,4rem)]">
      <div className="relative isolate flex w-full justify-center">
        <div
          aria-hidden="true"
          className="absolute -inset-y-8 inset-x-0 -z-10 bg-[radial-gradient(circle,var(--border)_1.2px,transparent_1.4px)] bg-size-[13px_13px] opacity-25 [mask-image:radial-gradient(ellipse_50%_50%,black_35%,transparent)]"
        />
        <CatConsole />
      </div>
      <h1 className="relative isolate mt-4 text-[clamp(1.5rem,7.85vw,2rem)] leading-[1.1] font-heading tracking-tight text-balance sm:text-5xl">
        {t(hasSearched ? 'results.noResultsTitle' : 'results.welcomeTitle')}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 16"
          preserveAspectRatio="none"
          className="absolute -bottom-1 left-[13%] -z-10 h-3 w-3/4 fill-main sm:h-4"
        >
          <path d="M0 9Q90 -3 240 2l-6 5 4 4Q126 6 4 16l4-4Z" />
        </svg>
      </h1>
      <p className="mt-5 max-w-lg text-sm text-balance sm:text-base">
        {t(hasSearched ? 'results.noResultsDescription' : 'results.welcomeSearch')}
      </p>
      {describeHandler && (
        <div className="mt-5 w-full sm:mt-6">
          {hasSearched ? (
            <RefineSearch onDescribed={describeHandler} onSearch={onSearchFilters} />
          ) : (
            <DescribeGame onDescribed={describeHandler} onSearch={onSearchFilters} />
          )}
        </div>
      )}
      <Snippets lost={hasSearched}/>
    </div>
  );
};
