import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toHighResScreenshotUrl } from '@/lib/imageUrls';

interface ScreenshotLightboxProps {
  title: string;
  screenshots: readonly string[];
  activeIndex: number | null;
  onChangeIndex: (index: number | null) => void;
}

export const ScreenshotLightbox = ({
  title,
  screenshots,
  activeIndex,
  onChangeIndex,
}: ScreenshotLightboxProps): ReactNode => {
  const { t } = useTranslation();
  const total = screenshots.length;
  const isOpen = activeIndex !== null && total > 0;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && total > 1) {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + total) % total);
      } else if (event.key === 'ArrowRight' && total > 1) {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % total);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeIndex, total, onChangeIndex]);

  const currentUrl = activeIndex !== null ? screenshots[activeIndex] : undefined;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onChangeIndex(null)}>
      <DialogContent className="max-w-5xl w-[calc(100%-2rem)] p-4 sm:p-6">
        <DialogHeader className="pr-10">
          <DialogTitle className="font-heading text-base truncate">
            {title}
            {activeIndex !== null && total > 1 && ` (${activeIndex + 1}/${total})`}
          </DialogTitle>
        </DialogHeader>

        {currentUrl !== undefined && (
          <div className="relative flex items-center justify-center bg-black rounded-base border-2 border-border overflow-hidden">
            <img
              src={toHighResScreenshotUrl(currentUrl)}
              alt={`${title} screenshot ${(activeIndex ?? 0) + 1}`}
              className="max-h-[75vh] w-auto object-contain"
            />

            {total > 1 && activeIndex !== null && (
              <>
                <button
                  type="button"
                  aria-label={t('gameDetail.prevScreenshot')}
                  onClick={() => onChangeIndex((activeIndex - 1 + total) % total)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-base bg-background/95 text-foreground border-2 border-border hover:bg-main hover:text-main-foreground transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label={t('gameDetail.nextScreenshot')}
                  onClick={() => onChangeIndex((activeIndex + 1) % total)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-base bg-background/95 text-foreground border-2 border-border hover:bg-main hover:text-main-foreground transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
