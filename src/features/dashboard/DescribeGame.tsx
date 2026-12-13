import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PencilLine, Sparkles } from 'lucide-react';
import { findFilters } from '@/api/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { readSessionString, writeSessionString } from '@/lib/storage';
import type { FilterState } from '@/models/AppTypes';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';

interface DescribeGameProps {
  onDescribed: (result: FiltersResponse) => void;
  compact?: boolean;
  mode?: 'describe' | 'refine';
  currentFilters?: FilterState | undefined;
  onSearch?: ((filters: SearchFilters, search: string) => void) | undefined;
}

type ParseUiState =
  | { status: 'idle' }
  | { status: 'parsing' }
  | { status: 'error'; message: string };

const DRAFT_KEY = 'ftg-describe-draft';

interface DescribeFormProps {
  compact: boolean;
  isRefine: boolean;
  description: string;
  parseState: ParseUiState;
  onDescriptionChange: (value: string) => void;
  onSubmit: () => void;
}

const DescribeForm = ({
  compact,
  isRefine,
  description,
  parseState,
  onDescriptionChange,
  onSubmit,
}: DescribeFormProps): ReactNode => {
  const { t } = useTranslation();
  const isParsing = parseState.status === 'parsing';
  const placeholderKey = isRefine ? 'describe.refinePlaceholder' : 'describe.placeholder';
  const submitKey = isRefine ? 'describe.refineButton' : 'describe.button';

  return (
    <>
      {!compact && (
        <label className="text-xs font-heading uppercase tracking-widest mb-2 block">
          {t('describe.title')}
        </label>
      )}
      <Textarea
        value={description}
        onChange={(event) => onDescriptionChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            onSubmit();
          }
        }}
        placeholder={t(placeholderKey)}
        disabled={isParsing}
        rows={compact ? 3 : 4}
        autoFocus={compact}
        className="resize-y shadow-shadow"
      />
      <div className="mt-2">
        <Button
          onClick={onSubmit}
          disabled={isParsing || description.trim().length === 0}
          className="w-full"
        >
          {isParsing ? t('describe.parsing') : t(submitKey)}
        </Button>
      </div>
      {parseState.status === 'error' && (
        <p className="mt-2 text-sm font-heading">{parseState.message}</p>
      )}
    </>
  );
};

export const DescribeGame = ({
  onDescribed,
  compact = false,
  mode = 'describe',
  currentFilters,
  onSearch,
}: DescribeGameProps): ReactNode => {
  const { t } = useTranslation();
  const isRefine = mode === 'refine';
  const [description, setDescription] = useState(() =>
    isRefine ? '' : readSessionString(DRAFT_KEY),
  );
  const [parseState, setParseState] = useState<ParseUiState>({ status: 'idle' });
  const [isModalOpen, setModalOpen] = useState(false);

  const handleDescriptionChange = (value: string) => {
    setDescription(value);
    if (!isRefine) {
      writeSessionString(DRAFT_KEY, value);
    }
  };

  const handleDescribe = async () => {
    const text = description.trim();
    if (text.length === 0 || parseState.status === 'parsing') return;

    setParseState({ status: 'parsing' });
    try {
      const result = await findFilters(text, isRefine ? currentFilters : undefined);
      onDescribed(result);
      if (isRefine) {
        setDescription('');
      }
      setModalOpen(false);
      setParseState({ status: 'idle' });
      const resolvedSearch =
        result.search.length > 0 ? result.search : (result.filters.search ?? '');
      onSearch?.(result.filters, resolvedSearch);
    } catch {
      setParseState({ status: 'error', message: t('describe.error') });
    }
  };

  const formNode = (
    <DescribeForm
      compact={compact}
      isRefine={isRefine}
      description={description}
      parseState={parseState}
      onDescriptionChange={handleDescriptionChange}
      onSubmit={() => void handleDescribe()}
    />
  );

  if (compact) {
    const triggerLabel = t(isRefine ? 'describe.refineTrigger' : 'describe.trigger');
    const titleLabel = t(isRefine ? 'describe.refineTitle' : 'describe.titleCompact');
    const descLabel = t(isRefine ? 'describe.refineDescription' : 'describe.description');

    return (
      <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogTrigger asChild>
          <Button
            variant="neutral"
            size="sm"
            className="w-full md:w-auto md:px-3"
            title={triggerLabel}
          >
            {isRefine ? <Sparkles className="h-4 w-4" /> : <PencilLine className="h-4 w-4" />}
            {triggerLabel}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{titleLabel}</DialogTitle>
            <DialogDescription>{descLabel}</DialogDescription>
          </DialogHeader>
          <div className="text-left">{formNode}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return <div className="w-full max-w-4xl text-left">{formNode}</div>;
};
