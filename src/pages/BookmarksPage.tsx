import React from 'react';
import { Bookmark as BookmarkIcon, ExternalLink, Play, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { formatDateTime } from '../utils/id';

export const BookmarksPage: React.FC = () => {
  const { db, openInStudio, deleteBookmark } = useStudyHub();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Bookmarks
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Important lectures and resources saved for quick revision.
        </p>
      </div>

      {db.bookmarks.length === 0 ? (
        <div className="surface-card rounded-xl py-16 text-center">
          <BookmarkIcon className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No bookmarks saved yet</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Click the Bookmark button while watching any lecture in Learning Studio.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {db.bookmarks.map((bm) => {
            const subj = db.subjects.find((s) => s.id === bm.subjectId);
            return (
              <div
                key={bm.id}
                className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    {subj && (
                      <span className="rounded bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 font-mono text-blue-400">
                        {subj.shortName}
                      </span>
                    )}
                    <span>{formatDateTime(bm.createdAt)}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)] truncate">
                    {bm.title}
                  </h3>
                  {bm.note && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{bm.note}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {bm.resourceId && (
                    <button
                      type="button"
                      onClick={() =>
                        openInStudio({
                          resourceId: bm.resourceId!,
                          subjectId: bm.subjectId,
                          unitId: bm.unitId,
                          videoId: bm.videoId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Watch
                    </button>
                  )}
                  <a
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    title="Open externally"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => deleteBookmark(bm.id)}
                    className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400"
                    title="Remove bookmark"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
