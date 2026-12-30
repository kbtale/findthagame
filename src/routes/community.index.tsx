import { createFileRoute } from '@tanstack/react-router';
import { Board } from '@/features/community/Board';

export const Route = createFileRoute('/community/')({
  validateSearch: (search: Record<string, unknown>): { tab?: 'lost' | 'found' } => ({
    tab: search.tab === 'lost' ? 'lost' : 'found',
  }),
  component: function Community() {
    return <Board kind={Route.useSearch().tab ?? 'found'} />;
  },
});
