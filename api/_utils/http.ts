import type { VercelRequest, VercelResponse } from '@vercel/node';

const ALLOWED_ORIGINS = new Map<string, string>([
  ['http://localhost:5173', 'http://localhost:5173'],
  ['https://findthagame.vercel.app', 'https://findthagame.vercel.app'],
  ['https://findthagame.com', 'https://findthagame.com'],
  ['https://www.findthagame.com', 'https://www.findthagame.com'],
]);

const ALLOWED_HEADERS =
  'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version';

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parsePositiveIntId = (value: unknown): number | null => {
  const raw: unknown = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

export const applyCorsHeaders = (
  req: VercelRequest,
  res: VercelResponse,
  methods: readonly string[],
): void => {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const allowedOrigin = origin !== undefined ? ALLOWED_ORIGINS.get(origin) : undefined;

  res.setHeader('Vary', 'Origin');
  if (allowedOrigin !== undefined) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  res.setHeader('Access-Control-Allow-Methods', methods.join(','));
  res.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS);
};

export const handlePreflightAndMethod = (
  req: VercelRequest,
  res: VercelResponse,
  method: 'GET' | 'POST',
): boolean => {
  applyCorsHeaders(req, res, ['OPTIONS', method]);

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }

  if (req.method !== method) {
    res.status(405).json({ error: 'Method Not Allowed' });
    return true;
  }

  return false;
};
