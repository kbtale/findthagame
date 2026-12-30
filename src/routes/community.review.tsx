import { createFileRoute } from '@tanstack/react-router';
import { ReviewQueue } from '@/features/community/ReviewQueue';

export const Route = createFileRoute('/community/review')({ component: ReviewQueue });
