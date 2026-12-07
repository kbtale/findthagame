import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Bookmark, Trash, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { RecentSearch } from '@/hooks/useRecentSearches';
import { cn } from '@/lib/utils';

interface RecentSearchRowProps {
  search: RecentSearch;
  onSelect: () => void;
  onToggleBookmark: () => void;
  onDelete: () => void;
}

const RecentSearchRow = ({
  search,
  onSelect,
  onToggleBookmark,
  onDelete,
}: RecentSearchRowProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div
      className="group flex items-center gap-2 p-3 bg-secondary-background border-2 border-border rounded-base cursor-pointer hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none shadow-shadow transition-all"
      onClick={onSelect}
    >
      <div className="flex-1 min-w-0">
        <p className="font-heading text-sm truncate">
          {search.filters.search || t('dashboard.noSearchTerm')}
        </p>
        <p className="text-xs text-muted-foreground">
          {search.resultCount} {t('dashboard.results')} •{' '}
          {new Date(search.timestamp).toLocaleDateString()}
        </p>
      </div>
      <Button
        variant="neutral"
        size="icon"
        className={cn(
          'shrink-0',
          search.isBookmarked ? 'visible' : 'md:invisible md:group-hover:visible',
        )}
        onClick={(event) => {
          event.stopPropagation();
          onToggleBookmark();
        }}
        title={
          search.isBookmarked
            ? t('savedSearches.removeBookmark')
            : t('savedSearches.bookmarkSearch')
        }
      >
        <Bookmark className="w-4 h-4" fill={search.isBookmarked ? 'currentColor' : 'none'} />
      </Button>
      <Button
        variant="neutral"
        size="icon"
        className="shrink-0 md:invisible md:group-hover:visible"
        onClick={(event) => {
          event.stopPropagation();
          onDelete();
        }}
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
};

interface RecentSearchesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recentSearches?: readonly RecentSearch[] | undefined;
  onSelectSearch?: ((search: RecentSearch) => void) | undefined;
  onDeleteSearch?: ((id: string) => void) | undefined;
  onClearHistory?: (() => void) | undefined;
  onToggleBookmark?: ((id: string) => void) | undefined;
}

export const RecentSearchesDialog = ({
  open,
  onOpenChange,
  recentSearches = [],
  onSelectSearch,
  onDeleteSearch,
  onClearHistory,
  onToggleBookmark,
}: RecentSearchesDialogProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pr-16">
        {recentSearches.length > 0 && onClearHistory !== undefined && (
          <Button
            variant="neutral"
            size="sm"
            onClick={onClearHistory}
            className="absolute top-4 right-16"
          >
            <Trash className="w-4 h-4 md:mr-1" />
            <span className="hidden md:inline">{t('dashboard.clearHistory')}</span>
          </Button>
        )}
        <DialogHeader>
          <DialogTitle>{t('dashboard.recentInquiries')}</DialogTitle>
          <DialogDescription>{t('dashboard.recentSearchesDescription')}</DialogDescription>
        </DialogHeader>
        <div className="py-2 pr-2 max-h-[400px] overflow-y-auto overflow-x-hidden">
          {recentSearches.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              {t('dashboard.noRecentSearches')}
            </div>
          ) : (
            <div className="space-y-2">
              {recentSearches.map((search) => (
                <RecentSearchRow
                  key={search.id}
                  search={search}
                  onSelect={() => {
                    onSelectSearch?.(search);
                    onOpenChange(false);
                  }}
                  onToggleBookmark={() => onToggleBookmark?.(search.id)}
                  onDelete={() => onDeleteSearch?.(search.id)}
                />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
