import type { ReactNode } from 'react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

type PageSlot = number | 'ellipsis-start' | 'ellipsis-end';

const getVisiblePages = (currentPage: number, totalPages: number): PageSlot[] => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis-end', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis-start', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis-start', currentPage, 'ellipsis-end', totalPages];
};

interface ResultsPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const ResultsPagination = ({
  currentPage,
  totalPages,
  onPageChange,
}: ResultsPaginationProps): ReactNode => {
  if (totalPages <= 1) {
    return null;
  }

  const visiblePages = getVisiblePages(currentPage, totalPages);

  return (
    <Pagination className="overflow-x-auto">
      <PaginationContent className="flex-wrap justify-center gap-1">
        <PaginationItem>
          <PaginationPrevious
            onClick={() => currentPage > 1 && onPageChange(currentPage - 1)}
            className={currentPage === 1 ? 'opacity-50 pointer-events-none' : ''}
          />
        </PaginationItem>

        {visiblePages.map((slot) =>
          typeof slot === 'string' ? (
            <PaginationItem key={slot}>
              <span className="px-2">…</span>
            </PaginationItem>
          ) : (
            <PaginationItem key={slot}>
              <PaginationLink
                onClick={() => onPageChange(slot)}
                isActive={slot === currentPage}
              >
                {slot}
              </PaginationLink>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          <PaginationNext
            onClick={() => currentPage < totalPages && onPageChange(currentPage + 1)}
            className={currentPage === totalPages ? 'opacity-50 pointer-events-none' : ''}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
};
