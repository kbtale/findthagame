import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TokenManager } from '../tokenManager.js';

describe('TokenManager', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      TWITCH_CLIENT_ID: 'test-client-id',
      TWITCH_CLIENT_SECRET: 'super-secret-value',
    };
    TokenManager.resetForTests();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('sends OAuth credentials in the POST form body instead of the URL query string', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ access_token: 'tok-123', expires_in: 3600, token_type: 'bearer' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const token = await TokenManager.getInstance().getToken();

    expect(token).toBe('tok-123');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    let urlText = '';
    if (typeof url === 'string') {
      urlText = url;
    } else if (url instanceof URL) {
      urlText = url.toString();
    }
    expect(urlText).toBe('https://id.twitch.tv/oauth2/token');
    expect(urlText).not.toContain('super-secret-value');
    expect(urlText).not.toContain('test-client-id');
    expect(init?.method).toBe('POST');

    let bodyText = '';
    if (init?.body instanceof URLSearchParams) {
      bodyText = init.body.toString();
    } else if (typeof init?.body === 'string') {
      bodyText = init.body;
    }
    expect(bodyText).toContain('client_id=test-client-id');
    expect(bodyText).toContain('client_secret=super-secret-value');
    expect(bodyText).toContain('grant_type=client_credentials');
  });

  it('deduplicates concurrent token fetches into a single upstream request', async () => {
    let resolveResponse: ((res: Response) => void) | undefined;
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      () => new Promise<Response>((resolve) => { resolveResponse = resolve; }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const manager = TokenManager.getInstance();
    const first = manager.getToken();
    const second = manager.getToken();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveResponse?.(
      new Response(
        JSON.stringify({ access_token: 'dedup-token', expires_in: 3600, token_type: 'bearer' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const [tok1, tok2] = await Promise.all([first, second]);
    expect(tok1).toBe('dedup-token');
    expect(tok2).toBe('dedup-token');
  });
});
