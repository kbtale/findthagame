import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatMatchReason } from '@/lib/formatMatchReason';
import type { MatchReason } from '@/models/MatchReason';

interface MatchScoreBadgeProps {
  score: number;
  reasons?: readonly MatchReason[] | undefined;
}

export const MatchScoreBadge = ({ score, reasons = [] }: MatchScoreBadgeProps): ReactNode => {
  const { t } = useTranslation();
  const label = `${t('results.match')}: ${score.toFixed(2)}`;

  if (reasons.length === 0) {
    return <Badge variant="neutral">{label}</Badge>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span onClick={(event) => event.stopPropagation()} className="inline-flex">
          <Badge variant="neutral" className="cursor-help">
            {label}
            <Info className="w-3 h-3 opacity-70" />
          </Badge>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs space-y-1.5">
        <p className="text-xs font-heading uppercase">{t('matchReasons.title')}</p>
        <ul className="space-y-0.5 text-xs font-base">
          {reasons.map((reason, idx) => (
            <li key={`${reason.kind}-${idx}`}>• {formatMatchReason(reason, t)}</li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  );
};
