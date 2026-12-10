import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Edit3,
  ExternalLink,
  Globe,
  Mic,
  Play,
  Plus,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { YouTubeResource } from '../types/studyhub';
import { QuickAddResourceModal } from '../components/modals/QuickAddResourceModal';
import { searchYouTube, loadMoreYouTube, type YouTubeSearchResult } from '../services/youtubeSearch';
import { getYouTubeExternalUrl } from '../utils/youtube';
import { useVoiceSearch } from '../hooks/useVoiceSearch';

const QUICK_TOPICS = [
  'CampusX Machine Learning',
  'Gate Smashers Computer Networks',
  'Gate Smashers DAA',
  'Gate Smashers Operating System',
  'Backpropagation in Neural Networks',
  'Dijkstra Algorithm',
];

export const YouTubeLibraryPage: React.FC = () => {
  const { db, openInStudio, addResource, addChannel, deleteResource, youtubeSearchQuery } = useStudyHub();
  const [tab, setTab] = useState<'search' | 'saved'>('search');

  // Saved library state
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [langFilter, setLangFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<YouTubeResource | null>(null);

  // Live YouTube search state
  const [ytQuery, setYtQuery] = useState('');
  const [ytFilter, setYtFilter] = useState<'all' | 'video' | 'playlist' | 'channel'>('all');
  const [ytLoading, setYtLoading] = useState(false);
  const [ytLoadingMore, setYtLoadingMore] = useState(false);
  const [ytResults, setYtResults] = useState<YouTubeSearchResult[]>([]);
  const [ytContinuation, setYtContinuation] = useState<string | null>(null);
  const [ytError, setYtError] = useState('');
  const [saveSubjectId, setSaveSubjectId] = useState(db.subjects[0]?.id || '');
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.resources.filter((r) => {
      if (subjectFilter !== 'all' && r.subjectId !== subjectFilter) return false;
      if (langFilter !== 'all' && r.language !== langFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.channelName.toLowerCase().includes(q) ||
        r.instructor.toLowerCase().includes(q)
      );
    });
  }, [db.resources, search, subjectFilter, langFilter]);

  const runYouTubeSearch = async (queryText: string, filterOverride?: 'all' | 'video' | 'playlist' | 'channel') => {
    const q = queryText.trim();
    if (!q) return;
    setYtLoading(true);
    setYtError('');
    setYtContinuation(null);
    const res = await searchYouTube(q, filterOverride ?? ytFilter, db.settings.youtubeApiKey);
    setYtLoading(false);
    if (res.items.length > 0) {
      setYtResults(res.items);
    } else {
      const fallback: YouTubeSearchResult[] = db.resources.map((r) => ({
        id: r.playlistId || r.videoId || r.id,
        type: r.type,
        title: r.title,
        channelName: r.channelName,
        thumbnailUrl: r.videoId ? `https://i.ytimg.com/vi/${r.videoId}/hqdefault.jpg` : '',
        videoCount: r.type === 'playlist' ? 'Playlist' : undefined,
        url: r.url,
      }));
      setYtResults(fallback);
    }
    setYtContinuation(res.continuationToken || null);
    if (res.error && res.items.length === 0) setYtError(res.error);
  };

  const { listening: ytListening, interimText: ytInterim, voiceError: ytVoiceError, toggleListening: toggleYtMic } =
    useVoiceSearch((spoken) => {
      setYtQuery(spoken);
      void runYouTubeSearch(spoken);
    });

  const handleLoadMore = async () => {
    if (!ytContinuation || ytLoadingMore) return;
    setYtLoadingMore(true);
    const res = await loadMoreYouTube(ytContinuation);
    setYtLoadingMore(false);
    setYtResults((prev) => {
      const seen = new Set(prev.map((p) => `${p.type}_${p.id}`));
      const next = res.items.filter((i) => !seen.has(`${i.type}_${i.id}`));
      return [...prev, ...next];
    });
    setYtContinuation(res.continuationToken || null);
  };

  useEffect(() => {
    if (youtubeSearchQuery.trim()) {
      setTab('search');
      setYtQuery(youtubeSearchQuery);
      void runYouTubeSearch(youtubeSearchQuery);
    } else if (ytResults.length === 0) {
      void runYouTubeSearch('CampusX Gate Smashers BTech Computer Science');
    }
  }, [youtubeSearchQuery]);

  const handleSaveResult = (item: YouTubeSearchResult) => {
    if (item.type === 'channel') return;
    addResource({
      type: item.type,
      title: item.title,
      url: item.url,
      playlistId: item.type === 'playlist' ? item.id : undefined,
      videoId: item.type === 'video' ? item.id : undefined,
      channelName: item.channelName,
      instructor: item.channelName,
      subjectId: saveSubjectId || db.subjects[0]?.id || '',
      language: 'Hinglish',
      notes: 'Added from StudyHub YouTube Search',
      lectures: [],
    });
    setSavedIds((prev) => ({ ...prev, [item.id]: true }));
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Sleek Studio Header + Segmented Tabs + Add by URL */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-surface)] to-blue-600/5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/20 shrink-0">
            <Globe className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
              YouTube Library & Search
            </h1>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              Search all of YouTube inside StudyHub, watch in Studio, or save to your subjects.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setTab('search')}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-medium transition-colors ${
                tab === 'search'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Search YouTube
            </button>
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-medium transition-colors ${
                tab === 'saved'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              Saved ({db.resources.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            <Plus className="h-4 w-4 text-blue-400" />
            Add by URL
          </button>
        </div>
      </div>

      {tab === 'search' ? (
        <div className="space-y-5">
          {/* Unified Search Card */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runYouTubeSearch(ytQuery);
            }}
            className="surface-card rounded-2xl p-4 space-y-3"
          >
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={ytListening && ytInterim ? ytInterim : ytQuery}
                    onChange={(e) => setYtQuery(e.target.value)}
                    placeholder={
                      ytListening
                        ? 'Listening... speak your lecture or topic'
                        : 'Search any lecture, topic, channel, or playlist on YouTube...'
                    }
                    className="w-full h-10 pl-10 pr-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={toggleYtMic}
                  title={ytVoiceError || 'Search with your voice'}
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    ytListening
                      ? 'bg-blue-600 text-white ring-4 ring-blue-500/30 animate-pulse'
                      : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>

              <select
                value={ytFilter}
                onChange={(e) => {
                  const val = e.target.value as 'all' | 'video' | 'playlist' | 'channel';
                  setYtFilter(val);
                  if (ytQuery.trim()) void runYouTubeSearch(ytQuery, val);
                }}
                className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)]"
              >
                <option value="all">Videos & Playlists</option>
                <option value="video">Videos Only</option>
                <option value="playlist">Playlists Only</option>
                <option value="channel">Channels Only</option>
              </select>

              <button
                type="submit"
                disabled={ytLoading}
                className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm disabled:opacity-50 transition-colors shrink-0"
              >
                {ytLoading ? 'Searching...' : 'Search YouTube'}
              </button>
            </div>

            {/* Single-row Scrollable Chips + Compact Target Subject */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-1">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setYtQuery(topic);
                      void runYouTubeSearch(topic);
                    }}
                    className="shrink-0 rounded-lg bg-[var(--bg-elevated)] hover:bg-blue-500/15 border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-blue-400 transition-colors"
                  >
                    {topic}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="text-[11px] text-[var(--text-muted)]">Save to:</span>
                <select
                  value={saveSubjectId}
                  onChange={(e) => setSaveSubjectId(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
                >
                  {db.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </form>

          {ytError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400">
              {ytError}
            </div>
          )}

          {ytLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="surface-card rounded-xl h-64 animate-pulse" />
              ))}
            </div>
          ) : ytResults.length === 0 ? (
            <div className="surface-card rounded-2xl py-16 text-center">
              <Search className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Search any topic on YouTube
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Results load right here and play inside StudyHub’s Learning Studio.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {ytResults.map((item) => {
                const isSaved = savedIds[item.id];
                return (
                  <div
                    key={`${item.type}_${item.id}`}
                    className="surface-card rounded-xl overflow-hidden flex flex-col justify-between hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div>
                      <div className="relative aspect-video bg-black">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                            <Video className="h-8 w-8" />
                          </div>
                        )}
                        <span className="absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-medium uppercase text-white">
                          {item.type}
                        </span>
                        {(item.duration || item.videoCount) && (
                          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-mono text-white">
                            {item.duration || item.videoCount}
                          </span>
                        )}
                      </div>

                      <div className="p-4">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-2 leading-snug">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-secondary)] truncate">
                          {item.channelName}
                          {item.views ? ` · ${item.views}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      {item.type === 'channel' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setYtFilter('all');
                              setYtQuery(item.title);
                              void runYouTubeSearch(item.title, 'all');
                            }}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Browse Videos
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addChannel({
                                name: item.title,
                                teacherName: item.title,
                                description: item.description || 'YouTube Channel',
                                language: 'Hinglish',
                                url: item.url,
                                subjectIds: [],
                                rating: 5,
                                notes: '',
                              });
                              setSavedIds((prev) => ({ ...prev, [item.id]: true }));
                            }}
                            disabled={isSaved}
                            className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors ${isSaved
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                          >
                            {isSaved ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                            {isSaved ? 'Following' : 'Follow'}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openInStudio({
                                videoId: item.type === 'video' ? item.id : undefined,
                                playlistId: item.type === 'playlist' ? item.id : undefined,
                                title: item.title,
                                channelName: item.channelName,
                                url: item.url,
                                subjectId: saveSubjectId,
                              })
                            }
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Watch Now
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSaveResult(item)}
                            disabled={isSaved}
                            className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors ${isSaved
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                          >
                            {isSaved ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                            {isSaved ? 'Saved' : 'Save'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {ytContinuation && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={ytLoadingMore}
                onClick={handleLoadMore}
                className="h-9 px-6 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-50"
              >
                {ytLoadingMore ? 'Loading more from YouTube...' : 'Load More Results'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Saved Library Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter saved playlists, channels, or instructors..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            >
              <option value="all">All Subjects</option>
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName} — {s.name}
                </option>
              ))}
            </select>

            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            >
              <option value="all">All Languages</option>
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
            </select>
          </div>

          {filteredSaved.length === 0 ? (
            <div className="surface-card rounded-xl py-16 text-center">
              <Video className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
              <p className="text-sm font-medium text-[var(--text-primary)]">No matching resources</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Try clearing your filters or search YouTube to add new lectures.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSaved.map((res) => {
                const subj = db.subjects.find((s) => s.id === res.subjectId);
                const extUrl = getYouTubeExternalUrl(res);
                return (
                  <div
                    key={res.id}
                    className="surface-card rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[11px] font-mono text-blue-400">
                          {subj?.shortName || 'General'}
                        </span>
                        <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] capitalize">
                          {res.type}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">{res.language}</span>
                      </div>

                      <h3 className="mt-2.5 text-base font-semibold text-[var(--text-primary)]">
                        {res.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {res.channelName} · {res.instructor}
                      </p>
                      {res.notes && (
                        <p className="mt-2 text-xs text-[var(--text-muted)] line-clamp-2">{res.notes}</p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openInStudio({ resourceId: res.id, subjectId: res.subjectId })}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Watch in Studio
                      </button>

                      <div className="flex items-center gap-1">
                        <a
                          href={extUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open on YouTube"
                          className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(res);
                            setModalOpen(true);
                          }}
                          title="Edit resource"
                          className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteResource(res.id)}
                          title="Delete resource"
                          className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <QuickAddResourceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingResource={editing}
      />
    </div>
  );
};
