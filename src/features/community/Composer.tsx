import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, MessageCircleQuestion, PartyPopper, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { readSessionString } from '@/lib/storage';
import { languages, type Card, type Game } from '@/models/community';
import { CatConsole } from '@/features/dashboard/results/CatConsole';
import { copy, publicUrl, send, useTask } from './client';
import { GameName, Language, Memory, Picker } from './Fields';

interface Props {
  found: boolean;
  game?: Game | undefined;
}
const newId = () => ({
  id: crypto.randomUUID(),
  secret: crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', ''),
});

const Receipt = ({ url, found }: { url: string; found: boolean }): ReactNode => {
  const { t } = useTranslation();
  const { run } = useTask();
  return (
    <div className="grid min-w-0 gap-4">
      {found && (
        <div className="mx-auto">
          <CatConsole />
        </div>
      )}
      <p role="status" className="font-heading">
        {t('board.pending')}
      </p>
      <p>{t('board.private')}</p>
      <Input readOnly aria-label={t('board.manage')} value={url} onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => run(() => copy(url))}>
          <Copy />
          {t('board.copy')}
        </Button>
        <Button variant="neutral" asChild>
          <a href={url}>{t('board.manage')}</a>
        </Button>
      </div>
    </div>
  );
};

const Edit = ({
  found,
  draft,
  change,
}: {
  found: boolean;
  draft: Card;
  change: (v: Partial<Card>) => void;
}): ReactNode => {
  const { t } = useTranslation();
  const clue = readSessionString('ftg-describe-draft');
  return (
    <>
      {found &&
        (draft.game ? (
          <div className="flex justify-between gap-3">
            <GameName game={draft.game} />
            <Button
              variant="neutral"
              size="icon"
              aria-label={t('board.game')}
              onClick={() => change({ game: null })}
            >
              <Undo2 />
            </Button>
          </div>
        ) : (
          <Picker onPick={(game) => change({ game })} />
        ))}
      {found && (
        <label>
          {t('board.story')}
          <Textarea
            maxLength={500}
            value={draft.story}
            onChange={(e) => change({ story: e.target.value })}
          />
        </label>
      )}
      <label>
        {t(found ? 'board.original' : 'board.clue')}
        <Textarea
          maxLength={500}
          value={draft.clue}
          onChange={(e) => change({ clue: e.target.value })}
        />
      </label>
      {clue && !draft.clue && (
        <Button size="sm" variant="neutral" onClick={() => change({ clue: clue.slice(0, 500) })}>
          {t('board.import')}
        </Button>
      )}
      <label>
        {t(found ? 'board.duration' : 'board.platform')}
        <Input
          maxLength={72}
          value={draft.context}
          onChange={(e) => change({ context: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex-1">
          {t('board.nickname')}
          <Input
            maxLength={32}
            value={draft.nickname}
            placeholder={t('board.anon')}
            onChange={(e) => change({ nickname: e.target.value })}
          />
        </label>
        <Language
          value={draft.language}
          onChange={(lang) => change({ language: languages.find((l) => l === lang) ?? 'en' })}
        />
      </div>
    </>
  );
};

const Form = ({ found, game }: Props): ReactNode => {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState<Card>({
    game: game ?? null,
    clue: '',
    story: '',
    nickname: '',
    context: '',
    community: false,
    language: languages.find((l) => l === i18n.language) ?? 'en',
  });
  const [preview, setPreview] = useState(false);
  const [url, setUrl] = useState('');
  const [identity] = useState(newId);
  const { busy, run } = useTask();
  const ready = found ? draft.game && draft.story.trim() : draft.clue.trim();
  if (url) return <Receipt url={url} found={found} />;
  if (!preview)
    return (
      <>
        <Edit found={found} draft={draft} change={(v) => setDraft({ ...draft, ...v })} />
        <Button disabled={!ready} onClick={() => setPreview(true)}>
          {t('board.preview')}
        </Button>
      </>
    );
  return (
    <>
      <Memory card={draft} />
      <Button
        disabled={busy}
        onClick={() =>
          run(async () => {
            await send({
              action: 'submit',
              ...identity,
              gameId: draft.game?.id ?? null,
              details: draft,
            });
            setUrl(`${publicUrl(identity.id)}?manage=true#manage=${identity.secret}`);
          })
        }
      >
        {t('board.send')}
      </Button>
      <Button disabled={busy} variant="neutral" onClick={() => setPreview(false)}>
        {t('gameDetail.back')}
      </Button>
    </>
  );
};

export const Composer = (props: Props): ReactNode => {
  const { t } = useTranslation();
  const label = t(props.found ? 'board.share' : 'board.ask');
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="whitespace-normal h-auto">
          {props.found ? <PartyPopper /> : <MessageCircleQuestion />}
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto text-sm">
        <DialogTitle className="pe-10">{label}</DialogTitle>
        <DialogDescription>{t('board.policy')}</DialogDescription>
        <Form {...props} />
      </DialogContent>
    </Dialog>
  );
};
