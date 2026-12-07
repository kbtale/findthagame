import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { optionLabel, type OptionNamespace } from '@/lib/optionLabels';

interface GameBadgeGroupProps {
  label: string;
  items: readonly string[];
  namespace?: OptionNamespace | undefined;
}

export const GameBadgeGroup = ({ label, items, namespace }: GameBadgeGroupProps): ReactNode => {
  const { t } = useTranslation();

  if (items.length === 0) {
    return null;
  }

  return (
    <div>
      <span className="font-heading uppercase text-xs opacity-60">{label}</span>
      <div className="flex flex-wrap gap-1 mt-1">
        {items.map((item) => (
          <Badge key={item} variant="neutral">
            {namespace !== undefined ? optionLabel(t, namespace, item) : item}
          </Badge>
        ))}
      </div>
    </div>
  );
};
