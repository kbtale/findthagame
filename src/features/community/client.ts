import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import i18n from '@/config/i18n';
import { response, type RequestData, type Result } from '@/models/community';

const request = async (body: string, key?: string): Promise<Result> => {
  const res = await fetch('/api/community', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Board': '1',
      ...(key ? { 'X-Board-Key': key } : {}),
    },
    body,
  });
  if (!res.ok) throw new Error(String(res.status));
  return response.parse(await res.json());
};

export const send = (data: RequestData, key?: string): Promise<Result> =>
  request(JSON.stringify(data), key);

export const failure = (error: unknown): void => {
  const code = error instanceof Error ? error.message : '';
  const keys: Record<string, string> = {
    '400': 'invalid',
    '409': 'changed',
    '429': 'slow',
    '403': 'denied',
    '404': 'missing',
  };
  toast.error(i18n.t(`board.${keys[code] ?? 'unavailable'}`));
};

export const useTask = (): { busy: boolean; run: (work: () => Promise<void>) => void } => {
  const [busy, setBusy] = useState(false);
  const run = (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    void work()
      .catch(failure)
      .finally(() => setBusy(false));
  };
  return { busy, run };
};

export const useBoard = (
  data: RequestData,
): { result: Result | null | undefined; refresh: () => void } => {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string; result: Result | null }>();
  const key = JSON.stringify(data);
  useEffect(() => {
    let current = true;
    const update = (result: Result | null) => {
      if (current) setState({ key, result });
    };
    void request(key)
      .then(update)
      .catch(() => update(null));
    return () => {
      current = false;
    };
  }, [key, version]);
  return {
    result: state?.key === key ? state.result : undefined,
    refresh: () => setVersion((v) => v + 1),
  };
};

export const publicUrl = (id: string): string => `${location.origin}/community/${id}`;

export const copy = async (value: string): Promise<void> => {
  await navigator.clipboard.writeText(value);
  toast.success(i18n.t('gameDetail.linkCopied'));
};
