import { VidLinkPlayer } from '@/features/details/components/video-player';
import { BackButton } from '@/components/shared/back-button';
import { TmdbService } from '@/services/tmdb.service';

export const revalidate = 3600;

interface PlayTvPageProps {
  params: Promise<{
    id: string;
    season: string;
    episode: string;
  }>;
}

export default async function PlayTvPage({ params }: PlayTvPageProps) {
  const { id, season, episode } = await params;
  const show = await TmdbService.getTvDetails(id);
  const mediaTitle = show ? `${show.title} - S${season} E${episode}` : `Season ${season} Episode ${episode}`;
  
  return (
    <div className="h-[100dvh] w-screen bg-black overflow-hidden relative">
      <VidLinkPlayer 
        tmdbId={id} 
        type="tv" 
        season={parseInt(season, 10)} 
        episode={parseInt(episode, 10)} 
        mediaTitle={mediaTitle}
        posterPath={show?.posterPath}
      />
    </div>
  );
}
