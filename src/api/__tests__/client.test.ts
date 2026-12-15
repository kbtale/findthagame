import { afterEach, describe, expect, it, vi } from 'vitest';
import { toHighResScreenshotUrl } from '@/lib/imageUrls';
import type { IGDBGame } from '@/models/IGDBTypes';
import { fetchGameById, mapIGDBGameToGameResult, type ApiError } from '../client';

describe('API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps IGDB games safely when involved_companies contains missing company records', () => {
    const raw: IGDBGame = {
      id: 42,
      name: 'Shadow of the Colossus',
      involved_companies: [
        { id: 1, developer: true, publisher: false, porting: false, supporting: false },
        {
          id: 2,
          developer: true,
          publisher: false,
          porting: false,
          supporting: false,
          company: { id: 9, name: 'Team Ico' },
        },
      ],
      screenshots: [{ url: '//images.igdb.com/igdb/image/upload/t_thumb/abc.jpg' }],
    };

    const mapped = mapIGDBGameToGameResult(raw);
    expect(mapped.companies).toEqual(['Team Ico (Developer)']);
    expect(mapped.screenshots).toEqual([
      'https://images.igdb.com/igdb/image/upload/t_screenshot_med/abc.jpg',
    ]);
    expect(toHighResScreenshotUrl(mapped.screenshots[0] ?? '')).toBe(
      'https://images.igdb.com/igdb/image/upload/t_1080p/abc.jpg',
    );
  });

  it('throws typed ApiError on 429 and 5xx HTTP responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('Too many', { status: 429 })),
    );

    await expect(fetchGameById(1)).rejects.toMatchObject({
      name: 'ApiError',
      status: 429,
    } satisfies Partial<ApiError>);

    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('Boom', { status: 502 })),
    );

    await expect(fetchGameById(1)).rejects.toMatchObject({
      name: 'ApiError',
      status: 502,
    } satisfies Partial<ApiError>);
  });
});
