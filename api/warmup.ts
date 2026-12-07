import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handlePreflightAndMethod } from './_utils/http.js';
import { TokenManager } from './_utils/tokenManager.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflightAndMethod(req, res, 'GET')) {
    return;
  }

  try {
    const token = await TokenManager.getInstance().getToken();
    res.status(200).json({
      status: 'warm',
      tokenValid: token.length > 0,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Warmup error:', error);
    res.status(500).json({ status: 'error' });
  }
}
