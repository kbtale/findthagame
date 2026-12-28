import { createFileRoute } from '@tanstack/react-router';
import { Post } from '@/features/community/Post';

export const Route = createFileRoute('/community/$postId')({
  validateSearch: (search: Record<string, unknown>): { manage?: boolean } => ({
    manage: search.manage === true,
  }),
  component: function Detail() {
    return <Post id={Route.useParams().postId} manage={Route.useSearch().manage === true} />;
  },
});
