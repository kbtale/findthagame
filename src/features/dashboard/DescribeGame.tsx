import { useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { CarFront, Ghost, LoaderCircle, PencilLine, Search, Sprout, X } from 'lucide-react';
import { ApiError, findFilters } from '@/api/client';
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
import type { RootState } from '@/store/store';

interface DescribeGameProps {
  onDescribed: (result: FiltersResponse) => void;
  onSearch?: ((filters: SearchFilters, search: string) => void) | undefined;
}

type ParseUiState =
  | { status: 'idle' }
  | { status: 'parsing' }
  | { status: 'error'; message: string };

const DRAFT_KEY = 'ftg-describe-draft';

const descriptionErrorKey = (error: unknown): string => {
  if (!(error instanceof ApiError)) return 'describe.error';
  if (error.status === 429) return 'describe.rateLimit';
  if (error.status >= 500) return 'describe.unavailable';
  return 'describe.error';
};

const EXAMPLES = [
  { key: 'racing', icon: CarFront, color: 'bg-[#ffb5c6]' },
  { key: 'ghost', icon: Ghost, color: 'bg-[#cdc1ff]' },
  { key: 'farm', icon: Sprout, color: 'bg-[#91e9bf]' },
] as const;

const MemoryExamples = ({
  description,
  onPick,
}: {
  description: string;
  onPick: (value: string) => void;
}): ReactNode => {
  const { t } = useTranslation();
  if (description && !EXAMPLES.some(({ key }) => description === t(`examples.${key}Text`))) {
    return null;
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
      <span className="w-full text-center text-sm sm:w-auto sm:me-1">{t('examples.try')}</span>
      {EXAMPLES.map(({ key, icon: Icon, color }) => (
        <Button
          key={key}
          size="sm"
          className={`${color} h-auto min-h-10 whitespace-normal px-2.5 text-xs max-[380px]:gap-1 max-[380px]:px-1.5 sm:text-sm`}
          onClick={() => onPick(t(`examples.${key}Text`))}
        >
          <Icon strokeWidth={2.5} />
          {t(`examples.${key}`)}
        </Button>
      ))}
    </div>
  );
};

interface DescribeFormProps {
  isRefine: boolean;
  description: string;
  parseState: ParseUiState;
  onDescriptionChange: (value: string) => void;
  onSubmit: () => void;
}

const DescribeSubmit = ({
  isRefine,
  description,
  parseState,
  onSubmit,
}: Omit<DescribeFormProps, 'onDescriptionChange'>): ReactNode => {
  const { t } = useTranslation();
  const isParsing = parseState.status === 'parsing';
  const submitKey = isRefine ? 'describe.refineButton' : 'describe.button';

  return (
    <Button
      onClick={onSubmit}
      disabled={isParsing || description.trim().length === 0}
      className="mt-4 h-auto min-h-12 w-full whitespace-normal text-base font-heading disabled:bg-main/55 disabled:text-black/65 disabled:opacity-100 [&_svg]:size-5"
    >
      {isParsing ? <LoaderCircle className="motion-safe:animate-spin" /> : <Search strokeWidth={3} />}
      {isParsing ? t('describe.parsing') : t(submitKey)}
    </Button>
  );
};

const DescribeForm = ({
  isRefine,
  description,
  parseState,
  onDescriptionChange,
  onSubmit,
}: DescribeFormProps): ReactNode => {
  const { t } = useTranslation();
  const inputId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const isParsing = parseState.status === 'parsing';
  const placeholderKey = isRefine ? 'describe.refinePlaceholder' : 'describe.placeholder';

  const replaceText = (value: string) => {
    onDescriptionChange(value);
    input.current?.focus();
  };

  return (
    <>
      {!isRefine && (
        <div className="mb-2 flex min-h-8 items-center justify-between gap-2">
          <label htmlFor={inputId} className="flex items-center gap-2 text-xs font-heading uppercase tracking-widest">
            <PencilLine className="size-4 shrink-0" />
            {t('describe.title')}
          </label>
          {description && (
            <button
              type="button"
              className="flex min-h-8 cursor-pointer items-center gap-1 text-xs hover:underline"
              onClick={() => replaceText('')}
              disabled={isParsing}
            >
              <X className="size-4" />
              {t('filters.clear')}
            </button>
          )}
        </div>
      )}
      <Textarea
        ref={input}
        id={inputId}
        aria-label={isRefine ? t('describe.refineTitle') : undefined}
        value={description}
        onChange={(event) => onDescriptionChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onSubmit();
          }
        }}
        placeholder={t(placeholderKey)}
        disabled={isParsing}
        rows={isRefine ? 3 : 4}
        autoFocus={isRefine}
        className="field-sizing-content max-h-64 min-h-28 resize-y p-4 text-base leading-6 shadow-shadow placeholder:text-foreground/65 focus-visible:ring-main focus-visible:ring-offset-border"
      />
      <DescribeSubmit
        isRefine={isRefine}
        description={description}
        parseState={parseState}
        onSubmit={onSubmit}
      />
      {parseState.status === 'error' && (
        <p role="alert" className="mt-2 text-sm font-heading">{parseState.message}</p>
      )}
      {!isRefine && !isParsing && (
        <MemoryExamples description={description} onPick={replaceText} />
      )}
    </>
  );
};

export const DescribeGame = ({
  onDescribed,
  currentFilters,
  onSearch,
}: DescribeGameProps & { currentFilters?: FilterState }): ReactNode => {
  const { t } = useTranslation();
  const isRefine = currentFilters !== undefined;
  const [description, setDescription] = useState(() =>
    isRefine ? '' : readSessionString(DRAFT_KEY),
  );
  const [parseState, setParseState] = useState<ParseUiState>({ status: 'idle' });
  const [isModalOpen, setModalOpen] = useState(false);

  const handleDescriptionChange = (value: string) => {
    if (parseState.status === 'error') setParseState({ status: 'idle' });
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
      const result = await findFilters(text, currentFilters);
      onDescribed(result);
      if (isRefine) {
        setDescription('');
      }
      setModalOpen(false);
      setParseState({ status: 'idle' });
      const resolvedSearch =
        result.search.length > 0 ? result.search : (result.filters.search ?? '');
      onSearch?.(result.filters, resolvedSearch);
    } catch (error) {
      setParseState({ status: 'error', message: t(descriptionErrorKey(error)) });
    }
  };

  const formNode = (
    <DescribeForm
      isRefine={isRefine}
      description={description}
      parseState={parseState}
      onDescriptionChange={handleDescriptionChange}
      onSubmit={() => void handleDescribe()}
    />
  );

  if (isRefine) {
    const triggerLabel = t('describe.refineTrigger');

    return (
      <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogTrigger asChild>
          <Button
            variant="neutral"
            size="sm"
            className="w-full md:w-auto md:px-3"
            title={triggerLabel}
          >
            <PencilLine className="h-4 w-4" />
            {triggerLabel}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{t('describe.refineTitle')}</DialogTitle>
            <DialogDescription>{t('describe.refineDescription')}</DialogDescription>
          </DialogHeader>
          <div className="text-start">{formNode}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return <div className="text-start">{formNode}</div>;
};

export const RefineSearch = (props: DescribeGameProps): ReactNode => {
  const filters = useSelector((state: RootState) => state.detective);
  return <DescribeGame {...props} currentFilters={filters} />;
};
