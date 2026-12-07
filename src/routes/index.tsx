import { createFileRoute } from '@tanstack/react-router';
import { SearchResultsPage } from '@/features/dashboard/SearchResultsPage';

export const Route = createFileRoute('/')({
  component: SearchResultsPage,
});
