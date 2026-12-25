import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { fetchGameById } from '@/api/client';
import { MissingCover } from '@/features/dashboard/results/GameResultItem';
import type { GameResult, GameVideo, SimilarGameSummary } from '@/models/AppTypes';

interface LoadedExtras {
  gameId: number;
  videos: readonly GameVideo[];
  similarGames: readonly SimilarGameSummary[];
}

const useGameDetailExtras = (
  game: GameResult,
): { videos: readonly GameVideo[]; similarGames: readonly SimilarGameSummary[] } => {
  const [loaded, setLoaded] = useState<LoadedExtras | null>(null);
  const hasInlineExtras = game.videos !== undefined || game.similarGames !== undefined;

  useEffect(() => {
    if (hasInlineExtras) {
      return;
    }

    let cancelled = false;
    void fetchGameById(game.id)
      .then((detail) => {
        if (!cancelled) {
          setLoaded({
            gameId: game.id,
            videos: detail.videos ?? [],
            similarGames: detail.similarGames ?? [],
          });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [game.id, hasInlineExtras]);

  if (hasInlineExtras) {
    return {
      videos: game.videos ?? [],
      similarGames: game.similarGames ?? [],
    };
  }

  if (loaded?.gameId === game.id) {
    return { videos: loaded.videos, similarGames: loaded.similarGames };
  }

  return { videos: [], similarGames: [] };
};

const VideoFacadeCard = ({ video }: { video: GameVideo }): ReactNode => {
  const { t } = useTranslation();
  const [isPlaying, setPlaying] = useState(false);

  if (isPlaying) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-base border-2 border-border shadow-shadow bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
          title={video.name}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          className="w-full h-full"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={t('gameDetail.playVideo', { name: video.name })}
      className="group relative aspect-video w-full overflow-hidden rounded-base border-2 border-border shadow-shadow bg-black text-left cursor-pointer"
    >
      <img
        src={`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
        alt={video.name}
        loading="lazy"
        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="w-12 h-12 rounded-full bg-main text-main-foreground border-2 border-border shadow-shadow flex items-center justify-center group-hover:scale-105 transition-transform">
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </span>
      </span>
      <span className="absolute bottom-0 inset-x-0 px-2.5 py-1.5 text-xs font-heading bg-background/90 border-t-2 border-border truncate">
        {video.name}
      </span>
    </button>
  );
};

const GameVideosSection = ({ videos }: { videos: readonly GameVideo[] }): ReactNode => {
  const { t } = useTranslation();
  if (videos.length === 0) return null;

  return (
    <div>
      <span className="font-heading uppercase text-xs opacity-60">{t('gameDetail.videos')}</span>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
        {videos.map((video) => (
          <VideoFacadeCard key={video.videoId} video={video} />
        ))}
      </div>
    </div>
  );
};

const SimilarGamesSection = ({
  games,
}: {
  games: readonly SimilarGameSummary[];
}): ReactNode => {
  const { t } = useTranslation();
  if (games.length === 0) return null;

  return (
    <div className="@container">
      <span className="font-heading uppercase text-xs opacity-60">
        {t('gameDetail.similarGames')}
      </span>
      <div className="mt-2 grid grid-cols-1 gap-3 @min-[17rem]:grid-cols-2 @min-[33rem]:grid-cols-3 @min-[46rem]:grid-cols-4">
        {games.map((item) => (
          <Link
            key={item.id}
            to="/game/$gameId"
            params={{ gameId: String(item.id) }}
            title={item.title}
            className="flex min-w-0 items-center gap-2 rounded-base border-2 border-border bg-secondary-background p-1.5 shadow-[2px_2px_0_var(--border)] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-all @min-[33rem]:p-2"
          >
            <div className="relative h-11 w-8 shrink-0 overflow-hidden rounded-sm bg-background @min-[33rem]:h-12 @min-[33rem]:w-9">
              {item.coverUrl !== undefined ? (
                <img
                  src={item.coverUrl.replace('t_cover_big', 't_cover_small')}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <MissingCover id={item.id} />
              )}
            </div>
            <div className="min-w-0">
              <div className="line-clamp-2 text-xs font-heading leading-tight wrap-anywhere @min-[33rem]:text-sm @min-[33rem]:leading-tight">{item.title}</div>
              <div className="text-[11px] font-base opacity-70">{item.year ?? '-'}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const GameMediaExtras = ({ game }: { game: GameResult }): ReactNode => {
  const { videos, similarGames } = useGameDetailExtras(game);
  if (videos.length === 0 && similarGames.length === 0) {
    return null;
  }

  return (
    <>
      <GameVideosSection videos={videos} />
      <SimilarGamesSection games={similarGames} />
    </>
  );
};
