import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BookmarkX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { RecentSearch } from '@/hooks/useRecentSearches';

interface SavedSearchesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookmarkedSearches: readonly RecentSearch[];
  onSelectSearch: (search: RecentSearch) => void;
  onUnbookmark: (id: string) => void;
}

export const SavedSearchesDialog = ({
  open,
  onOpenChange,
  bookmarkedSearches,
  onSelectSearch,
  onUnbookmark,
}: SavedSearchesDialogProps): ReactNode => {
  const { t } = useTranslation();

  const handleSelect = (search: RecentSearch) => {
    onSelectSearch(search);
    onOpenChange(false);
  };

  const getSearchLabel = (search: RecentSearch): string => {
    const parts: string[] = [];
    const { filters } = search;

    if (filters.search) {
      parts.push(`"${filters.search}"`);
    }
    if (filters.genreIds.length > 0) {
      parts.push(t('savedSearches.nGenres', { count: filters.genreIds.length }));
    }
    if (filters.themeIds.length > 0) {
      parts.push(t('savedSearches.nThemes', { count: filters.themeIds.length }));
    }
    if (filters.platformIds.length > 0) {
      parts.push(t('savedSearches.platformFilter'));
    }
    if (filters.yearRange[0] !== 1970 || filters.yearRange[1] !== 2026) {
      parts.push(`${filters.yearRange[0]}-${filters.yearRange[1]}`);
    }

    return parts.length > 0 ? parts.join(' • ') : t('savedSearches.noFilters');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{t('savedSearches.title')}</DialogTitle>
        </DialogHeader>

        {bookmarkedSearches.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-12 text-muted-foreground text-center">
            <p>
              {t('savedSearches.emptyTitle')}
              <br />
              {t('savedSearches.emptyHint')}
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-neo">
            {bookmarkedSearches.map((search) => (
              <div
                key={search.id}
                className="group flex items-center gap-3 p-3 border-2 border-border rounded-base bg-background hover:bg-secondary-background transition-colors cursor-pointer"
                onClick={() => handleSelect(search)}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-heading text-sm truncate">{getSearchLabel(search)}</p>
                  <p className="text-xs text-muted-foreground">
                    {search.resultCount} {t('dashboard.results')} •{' '}
                    {new Date(search.timestamp).toLocaleDateString()}
                  </p>
                </div>

                <Button
                  variant="neutral"
                  size="icon"
                  className="md:opacity-0 md:group-hover:opacity-100 transition-opacity h-8 w-8"
                  onClick={(event) => {
                    event.stopPropagation();
                    onUnbookmark(search.id);
                  }}
                  title={t('savedSearches.removeBookmark')}
                >
                  <BookmarkX className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
