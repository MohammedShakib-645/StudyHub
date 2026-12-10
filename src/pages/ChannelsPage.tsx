import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Plus, Search, Star, Trash2, Tv, Video } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { LanguageOption } from '../types/studyhub';
import {
  loadMoreYouTube,
  searchYouTube,
  type YouTubeSearchResult,
} from '../services/youtubeSearch';
import { ModalShell } from '../components/ui/MotionPrimitives';

const CHANNEL_CATEGORIES = [
  { label: 'All CS & B.Tech', query: 'Computer Science Engineering Lectures' },
  { label: 'Machine Learning & AI', query: 'Machine Learning Deep Learning AI' },
  { label: 'Computer Networks', query: 'Computer Networks Gate Smashers Neso' },
  { label: 'DSA & Algorithms', query: 'Data Structures Algorithms Abdul Bari Striver' },
  { label: 'Operating Systems', query: 'Operating Systems DBMS Gate' },
  { label: 'Python & Coding', query: 'Python Programming CodeWithHarry Apna College' },
  { label: 'Web Development', query: 'Web Development React JavaScript' },
  { label: 'Math & Probability', query: '3Blue1Brown StatQuest Engineering Mathematics' },
];

export const ChannelsPage: React.FC = () => {
  const {
    db,
    addChannel,
    deleteChannel,
    openInStudio,
    setYoutubeSearchQuery,
    setActiveNav,
  } = useStudyHub();

  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(CHANNEL_CATEGORIES[0]);
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [discoverResults, setDiscoverResults] = useState<YouTubeSearchResult[]>([]);
  const [discoverContinuation, setDiscoverContinuation] = useState<string | null>(null);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Manual modal state
  const [name, setName] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<LanguageOption>('Hinglish');
  const [url, setUrl] = useState('');
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [rating, setRating] = useState(5);
  const [notes, setNotes] = useState('');

  const runChannelSearch = async (q: string) => {
    if (!q.trim()) return;
    setDiscoverLoading(true);
    setDiscoverContinuation(null);
    const res = await searchYouTube(q, 'channel', db.settings.youtubeApiKey);
    let channels = res.items.filter((i) => i.type === 'channel');
    let token = res.continuationToken || null;

    // Auto-fetch page 2 so a rich set of 35-40+ real channels appears immediately
    if (token && channels.length < 35) {
      const page2 = await loadMoreYouTube(token);
      const seen = new Set(channels.map((c) => c.id));
      const extra = page2.items.filter((i) => i.type === 'channel' && !seen.has(i.id));
      channels = [...channels, ...extra];
      token = page2.continuationToken || null;
    }

    setDiscoverResults(channels);
    setDiscoverContinuation(token);
    setDiscoverLoading(false);
  };

  useEffect(() => {
    void runChannelSearch(activeCategory.query);
  }, [activeCategory]);

  const handleLoadMoreChannels = async () => {
    if (!discoverContinuation || loadingMore) return;
    setLoadingMore(true);
    const res = await loadMoreYouTube(discoverContinuation);
    setLoadingMore(false);
    setDiscoverResults((prev) => {
      const seen = new Set(prev.map((c) => c.id));
      const extra = res.items.filter((i) => i.type === 'channel' && !seen.has(i.id));
      return [...prev, ...extra];
    });
    setDiscoverContinuation(res.continuationToken || null);
  };

  const handleBrowseChannel = (channelName: string) => {
    setYoutubeSearchQuery(channelName);
    setActiveNav('library');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !teacherName.trim()) return;
    addChannel({
      name: name.trim(),
      teacherName: teacherName.trim(),
      description: description.trim(),
      language,
      url: url.trim() || undefined,
      subjectIds,
      rating,
      notes: notes.trim(),
    });
    setName('');
    setTeacherName('');
    setDescription('');
    setUrl('');
    setSubjectIds([]);
    setNotes('');
    setOpen(false);
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            All YouTube Channels
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            Live access to all YouTube channels across every subject — no API key required.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
        >
          <Plus className="h-4 w-4" />
          Add Custom Channel
        </button>
      </div>

      {/* Category Chips + Live Channel Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CHANNEL_CATEGORIES.map((cat) => {
              const active = activeCategory.label === cat.label && !discoverQuery;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => {
                    setDiscoverQuery('');
                    setActiveCategory(cat);
                  }}
                  className={`shrink-0 h-8 px-3.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (discoverQuery.trim()) void runChannelSearch(discoverQuery);
            }}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <div className="relative flex-1 sm:w-72">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={discoverQuery}
                onChange={(e) => setDiscoverQuery(e.target.value)}
                placeholder="Search any channel on YouTube..."
                className="w-full h-9 pl-8 pr-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={discoverLoading}
              className="h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shrink-0"
            >
              {discoverLoading ? '...' : 'Search'}
            </button>
          </form>
        </div>

        {/* Discovered Channels Grid */}
        {discoverLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="text-xs text-[var(--text-muted)]">
              Showing {discoverResults.length} live YouTube channels
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {discoverResults.map((ch) => {
                const alreadySaved = db.channels.some(
                  (saved) => saved.name.toLowerCase() === ch.title.toLowerCase()
                );
                return (
                  <div
                    key={ch.id}
                    className="surface-card rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      {ch.thumbnailUrl ? (
                        <img
                          src={ch.thumbnailUrl}
                          alt={ch.title}
                          className="h-12 w-12 rounded-full object-cover shrink-0 border border-[var(--border-subtle)]"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold shrink-0">
                          {ch.title[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {ch.title}
                        </h3>
                        {ch.subscriberCount && (
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {ch.subscriberCount}
                          </p>
                        )}
                        {ch.description && (
                          <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">
                            {ch.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => handleBrowseChannel(ch.title)}
                        className="inline-flex items-center gap-1.5 h-7.5 px-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Videos
                      </button>

                      <button
                        type="button"
                        disabled={alreadySaved}
                        onClick={() =>
                          addChannel({
                            name: ch.title,
                            teacherName: ch.title,
                            description: ch.description || 'YouTube Educator',
                            language: 'Hinglish',
                            url: ch.url,
                            subjectIds: [],
                            rating: 5,
                            notes: '',
                          })
                        }
                        className={`inline-flex items-center gap-1 h-7.5 px-3 rounded-full text-xs font-medium border ${
                          alreadySaved
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {alreadySaved ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        {alreadySaved ? 'Saved' : 'Follow'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {discoverContinuation && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMoreChannels}
                  className="h-9 px-6 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-50"
                >
                  {loadingMore ? 'Loading more channels...' : 'Load More Channels'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Saved / Followed Channels */}
      <section className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          My Followed Channels ({db.channels.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {db.channels.map((ch) => {
            const playlists = db.resources.filter(
              (r) => r.channelId === ch.id || r.channelName.toLowerCase() === ch.name.toLowerCase()
            );
            return (
              <div key={ch.id} className="surface-card rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Tv className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">{ch.name}</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {ch.teacherName} · {ch.language}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: ch.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>

                {ch.description && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{ch.description}</p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {ch.subjectIds.map((sid) => {
                    const s = db.subjects.find((sub) => sub.id === sid);
                    if (!s) return null;
                    return (
                      <span
                        key={sid}
                        className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                      >
                        {s.shortName} · {s.name}
                      </span>
                    );
                  })}
                </div>

                {playlists.length > 0 && (
                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Saved Playlists ({playlists.length})
                    </div>
                    {playlists.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openInStudio({ resourceId: p.id, subjectId: p.subjectId })}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-blue-500/10 text-xs text-[var(--text-primary)] flex items-center justify-between transition-colors"
                      >
                        <span className="truncate">{p.title}</span>
                        <span className="text-[10px] text-blue-400 shrink-0 ml-2">Watch</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleBrowseChannel(ch.name)}
                      className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium"
                    >
                      <Video className="h-3.5 w-3.5" />
                      All Videos
                    </button>
                    {ch.url && (
                      <a
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        YouTube
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteChannel(ch.id)}
                    className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <ModalShell open={open} onClose={() => setOpen(false)} title="Add YouTube Channel">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Channel Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Neso Academy"
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Teacher Name
              </label>
              <input
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="e.g., Ankit Sir"
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageOption)}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              >
                <option value="Hinglish">Hinglish</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Rating (1-5)
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Channel URL (Optional)
            </label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/@..."
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Subjects Taught
            </label>
            <div className="flex flex-wrap gap-2">
              {db.subjects.map((s) => {
                const checked = subjectIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSubjectIds((prev) =>
                        checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-md text-xs border ${
                      checked
                        ? 'bg-blue-600 text-white border-blue-500'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {s.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 h-9 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 h-9 rounded-lg bg-blue-600 text-white text-xs font-medium">
              Save Channel
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
};
