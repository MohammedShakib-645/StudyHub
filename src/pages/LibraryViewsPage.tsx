import React from 'react';
import { Clock, History, Play, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { formatRelativeDate } from '../utils/id';

export const WatchLaterPage: React.FC = () => {
  const { watchLater, toggleWatchLater, openInStudio } = useStudyHub();

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Watch Later</h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Lectures queued for your upcoming study sessions ({watchLater.length}).
        </p>
      </div>

      {watchLater.length === 0 ? (
        <div className="surface-card rounded-xl py-16 text-center">
          <Clock className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">Watch Later is empty</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Hover over any video on Home or click Later in Watch Studio to queue it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {watchLater.map((item) => (
            <div key={item.id} className="surface-card rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative aspect-video bg-black">
                  {item.thumbnailUrl && (
                    <img src={item.thumbnailUrl} alt={item.title} className="w-full h-full object-cover" />
                  )}
                  {item.duration && (
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-mono text-white">
                      {item.duration}
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-2">{item.title}</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.channelName}</p>
                </div>
              </div>
              <div className="px-3.5 pb-3.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openInStudio({
                      videoId: item.videoId,
                      playlistId: item.playlistId,
                      title: item.title,
                      channelName: item.channelName,
                      url: item.url,
                      subjectId: item.subjectId,
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Watch
                </button>
                <button
                  type="button"
                  onClick={() => toggleWatchLater(item)}
                  className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400"
                  title="Remove"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const WatchHistoryPage: React.FC = () => {
  const { db, openInStudio } = useStudyHub();

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Watch History</h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Recently watched lectures and playlists across StudyHub.
        </p>
      </div>

      {db.watchHistory.length === 0 ? (
        <div className="surface-card rounded-xl py-16 text-center">
          <History className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No watch history yet</p>
        </div>
      ) : (
        <div className="surface-card rounded-xl divide-y divide-[var(--border-subtle)]">
          {db.watchHistory.map((w) => (
            <div key={w.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)] truncate">{w.title}</div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {formatRelativeDate(w.watchedAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  openInStudio({
                    resourceId: w.resourceId,
                    subjectId: w.subjectId,
                    unitId: w.unitId,
                    lectureIndex: w.playlistIndex,
                    videoId: w.videoId,
                  })
                }
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shrink-0"
              >
                <Play className="h-3 w-3 fill-current" />
                Resume
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
