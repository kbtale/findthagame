import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { reasons, type Review, type RequestData } from '@/models/community';
import { Language, Memory } from './Fields';
import { send, useTask } from './client';

type Decision = Extract<RequestData, { action: 'decide' }>;
const options = (item: Review): Decision['decision'][] => {
  if (item.hidden) return ['restore', 'remove'];
  if (item.reported) return ['dismiss', 'hide'];
  return ['approve', 'reject'];
};

const ReviewItem = ({
  item,
  decide,
  busy,
}: {
  item: Review;
  decide: (data: Decision) => void;
  busy: boolean;
}): ReactNode => {
  const { t } = useTranslation();
  const [reason, setReason] = useState<(typeof reasons)[number]>('spam');
  return (
    <article className="space-y-4 rounded-base border-2 bg-secondary-background p-4 shadow-shadow">
      {item.reported && <strong>{t('board.report')}</strong>}
      {item.hidden && <strong>{t('board.hidden')}</strong>}
      {item.published && (
        <div>
          <h3 className="font-heading">{t('board.published')}</h3>
          <Memory card={item.published} />
        </div>
      )}
      {item.pending && (
        <div>
          <h3 className="font-heading">{t('board.preview')}</h3>
          <Memory card={item.pending} />
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {options(item).includes('reject') && (
          <select
            className="rounded-base border-2 bg-background p-2"
            value={reason}
            aria-label={t('board.reject')}
            onChange={(e) => setReason(reasons.find((r) => r === e.target.value) ?? 'spam')}
          >
            {reasons.map((r) => (
              <option value={r} key={r}>
                {t(`board.${r}`)}
              </option>
            ))}
          </select>
        )}
        {options(item).map((decision) => (
          <Button
            key={decision}
            disabled={busy}
            onClick={() => {
              if (decision === 'remove' && !window.confirm(t('board.delete') + '?')) return;
              decide({ action: 'decide', id: item.id, version: item.version, decision, reason });
            }}
          >
            {t(`board.${decision}`)}
          </Button>
        ))}
      </div>
    </article>
  );
};

export const ReviewQueue = (): ReactNode => {
  const { t } = useTranslation();
  const [key, setKey] = useState('');
  const [queue, setQueue] = useState<Review[]>();
  const [lang, setLang] = useState('');
  const [kind, setKind] = useState('');
  const { run, busy } = useTask();
  const reload = (decision?: Decision) =>
    run(async () => {
      if (decision) await send(decision, key);
      setQueue((await send({ action: 'queue' }, key)).queue);
    });
  const visible = queue?.filter((item) => {
    const value = item.pending ?? item.published;
    return (!lang || value?.language === lang) && (!kind || kind === (value?.game ? 'found' : 'lost'));
  });
  return (
    <section className="mx-auto max-w-3xl space-y-5 pb-10">
      <h1 className="text-3xl font-heading">{t('board.review')}</h1>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          reload();
        }}
      >
        {!queue && (
          <Input
            required
            type="password"
            autoComplete="current-password"
            aria-label={t('board.key')}
            placeholder={t('board.key')}
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        )}
        <Button disabled={busy}>{t(queue ? 'board.refresh' : 'board.review')}</Button>
        {queue && (
          <Button
            type="button"
            variant="neutral"
            disabled={busy}
            onClick={() => {
              setQueue(undefined);
              setKey('');
            }}
          >
            {t('board.logout')}
          </Button>
        )}
      </form>
      {queue && (
        <div className="flex flex-wrap gap-3">
          <Language value={lang} onChange={setLang} all />
          <select
            aria-label={t('board.title')}
            className="rounded-base border-2 bg-secondary-background px-2"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="">{t('board.title')}</option>
            <option value="lost">{t('board.lost')}</option>
            <option value="found">{t('board.found')}</option>
          </select>
        </div>
      )}
      {visible?.length === 0 && <p>{t('board.empty')}</p>}
      {visible?.map((item) => (
        <ReviewItem key={item.id} item={item} decide={reload} busy={busy} />
      ))}
    </section>
  );
};
