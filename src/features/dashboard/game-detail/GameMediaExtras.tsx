import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { fetchGameById } from '@/api/client';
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
  const navigate = useNavigate();
  if (games.length === 0) return null;

  return (
    <div>
      <span className="font-heading uppercase text-xs opacity-60">
        {t('gameDetail.similarGames')}
      </span>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
        {games.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => void navigate({ to: '/game/$gameId', params: { gameId: String(item.id) } })}
            className="text-left bg-background border-2 border-border rounded-base shadow-shadow overflow-hidden hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer flex flex-col"
          >
            <div className="aspect-[264/352] w-full bg-secondary-background flex items-center justify-center overflow-hidden">
              {item.coverUrl !== undefined ? (
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-heading opacity-20">{t('results.noImage')}</span>
              )}
            </div>
            <div className="p-2 border-t-2 border-border">
              <div className="font-heading text-xs truncate">{item.title}</div>
              <div className="text-[11px] font-base opacity-70">{item.year ?? '-'}</div>
            </div>
          </button>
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
