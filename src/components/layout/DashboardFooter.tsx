import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Coffee, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const DashboardFooter = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <footer className="hidden lg:block mt-auto mx-0 mb-0 p-4 border-2 border-border bg-main shadow-shadow rounded-base">
      <div className="flex items-center justify-center gap-4 flex-wrap">
        <span className="text-sm text-main-foreground">{t('about.poweredBy')}</span>
        <Button variant="neutral" size="sm" asChild>
          <a href="https://www.igdb.com/" target="_blank" rel="noopener noreferrer">
            IGDB API
          </a>
        </Button>
        <span className="text-sm text-main-foreground">&</span>
        <Button variant="neutral" size="sm" asChild>
          <a href="https://groq.com/" target="_blank" rel="noopener noreferrer">
            Groq AI
          </a>
        </Button>
        <span className="text-sm text-main-foreground italic">{t('about.notAffiliated')}</span>
        <Button
          size="sm"
          onClick={() => window.open('https://ko-fi.com/U7U11S2E9Q', '_blank')}
          className="gap-2 bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90 border-2 border-border shadow-shadow"
        >
          <Coffee className="w-4 h-4" />
          {t('about.supportButton')}
          <ExternalLink className="w-3 h-3 opacity-50" />
        </Button>
      </div>
    </footer>
  );
};
