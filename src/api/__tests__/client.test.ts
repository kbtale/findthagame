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

  it('maps valid YouTube videos and similar games while rejecting malformed video IDs', () => {
    const raw: IGDBGame = {
      id: 99,
      name: 'Ico',
      videos: [
        { video_id: 'dQw4w9WgXcQ', name: 'Launch Trailer' },
        { video_id: 'bad/id?inject=1', name: 'Invalid' },
      ],
      similar_games: [
        {
          id: 42,
          name: 'Shadow of the Colossus',
          cover: { url: '//images.igdb.com/igdb/image/upload/t_thumb/sotc.jpg' },
          first_release_date: 1129593600,
        },
      ],
    };

    const mapped = mapIGDBGameToGameResult(raw);
    expect(mapped.videos).toEqual([{ videoId: 'dQw4w9WgXcQ', name: 'Launch Trailer' }]);
    expect(mapped.similarGames).toEqual([
      {
        id: 42,
        title: 'Shadow of the Colossus',
        coverUrl: 'https://images.igdb.com/igdb/image/upload/t_cover_big/sotc.jpg',
        year: 2005,
      },
    ]);
  });
});
