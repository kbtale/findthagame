import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchScreenshotsByGameIds } from '../igdbClient';
import { TokenManager } from '../tokenManager';

describe('fetchScreenshotsByGameIds', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.TWITCH_CLIENT_ID;
  });

  it('chunks large game id lists into multiple IGDB requests so later games keep screenshots', async () => {
    process.env.TWITCH_CLIENT_ID = 'test-client-id';
    vi.spyOn(TokenManager.getInstance(), 'getToken').mockResolvedValue('mock-token');

    const fetchMock = vi.fn<typeof fetch>().mockImplementation((_url, init) => {
      const body = typeof init?.body === 'string' ? init.body : '';
      if (body.includes('1,2,3')) {
        return Promise.resolve(
          new Response(JSON.stringify([{ game: 1, url: '//img/1.jpg' }]), { status: 200 }),
        );
      }
      if (body.includes('85')) {
        return Promise.resolve(
          new Response(JSON.stringify([{ game: 85, url: '//img/85.jpg' }]), { status: 200 }),
        );
      }
      return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    const ids = Array.from({ length: 85 }, (_, index) => index + 1);
    const map = await fetchScreenshotsByGameIds(ids);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(map.get(1)).toEqual([{ url: '//img/1.jpg' }]);
    expect(map.get(85)).toEqual([{ url: '//img/85.jpg' }]);
  });
});
