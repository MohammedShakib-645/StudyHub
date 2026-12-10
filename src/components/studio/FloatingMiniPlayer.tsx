import React from 'react';
import { Maximize2, X } from 'lucide-react';
import { useStudyHub } from '../../context/StudyHubContext';

export const FloatingMiniPlayer: React.FC = () => {
  const { db, studioTarget, miniPlayerActive, setMiniPlayerActive, openInStudio } = useStudyHub();

  if (!miniPlayerActive || !studioTarget) return null;

  const res = studioTarget.resourceId
    ? db.resources.find((r) => r.id === studioTarget.resourceId)
    : null;
  const videoId = studioTarget.videoId || res?.videoId;
  const playlistId = studioTarget.playlistId || res?.playlistId;
  const title = studioTarget.title || res?.title || 'StudyHub Lecture';
  const channel = studioTarget.channelName || res?.channelName || 'YouTube';

  if (!videoId && !playlistId) return null;

  const src = videoId
    ? `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1`
    : `https://www.youtube.com/embed/videoseries?list=${playlistId}&rel=0&modestbranding=1`;

  return (
    <div className="fixed bottom-20 lg:bottom-4 right-4 z-40 w-72 sm:w-80 rounded-xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">{title}</div>
          <div className="text-[10px] text-[var(--text-muted)] truncate">{channel}</div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => openInStudio(studioTarget)}
            title="Expand to Watch Studio"
            className="h-6 w-6 rounded flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMiniPlayerActive(false)}
            title="Close Mini Player"
            className="h-6 w-6 rounded flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="aspect-video bg-black">
        <iframe
          src={src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
};
