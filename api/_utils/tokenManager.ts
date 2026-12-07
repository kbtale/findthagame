interface TwitchTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

const TOKEN_REFRESH_BUFFER_MS = 60_000;
const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';

export class TokenManager {
  private static instance: TokenManager | null = null;
  private accessToken: string | null = null;
  private expiry = 0;
  private inFlight: Promise<string> | null = null;

  public static getInstance(): TokenManager {
    TokenManager.instance ??= new TokenManager();
    return TokenManager.instance;
  }

  public static resetForTests(): void {
    TokenManager.instance = null;
  }

  public async getToken(): Promise<string> {
    if (this.accessToken !== null && Date.now() < this.expiry - TOKEN_REFRESH_BUFFER_MS) {
      return this.accessToken;
    }

    this.inFlight ??= this.fetchNewToken().finally(() => {
      this.inFlight = null;
    });

    return await this.inFlight;
  }

  private async fetchNewToken(): Promise<string> {
    const clientId = process.env.TWITCH_CLIENT_ID;
    const clientSecret = process.env.TWITCH_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('Missing Twitch Credentials.');
    }

    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    });

    try {
      const response = await fetch(TWITCH_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });

      if (!response.ok) {
        throw new Error(`Twitch auth failed with status ${response.status}`);
      }

      const data = (await response.json()) as TwitchTokenResponse;
      this.accessToken = data.access_token;
      this.expiry = Date.now() + data.expires_in * 1000;
      return data.access_token;
    } catch (error) {
      console.error('Token generation failed:', error);
      throw new Error('Token generation failed', { cause: error });
    }
  }
}
