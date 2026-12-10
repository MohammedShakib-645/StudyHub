import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  EyeOff,
  Flame,
  Laptop,
  Lightbulb,
  Play,
  Plus,
  Video,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { searchYouTube, loadMoreYouTube, type YouTubeSearchResult } from '../services/youtubeSearch';

const DEFAULT_CHIPS = [
  { label: 'All', query: 'Gate Smashers CampusX' },
  { label: 'Live', query: 'Computer Science live lecture Gate Smashers' },
  { label: 'Computer Science', query: 'Computer Science full course' },
  { label: 'Data Structures', query: 'Data Structures and Algorithms complete course' },
  { label: 'Machine Learning', query: 'CampusX 100 Days of Machine Learning' },
  { label: 'Computer Networks', query: 'Gate Smashers Computer Networks' },
  { label: 'Algorithms', query: 'Gate Smashers DAA Abdul Bari Algorithms' },
  { label: 'Operating Systems', query: 'Gate Smashers Operating System' },
  { label: 'Python', query: 'Python full course for beginners' },
  { label: 'Web Development', query: 'Full Stack Web Development course' },
  { label: 'Recently Uploaded', query: 'Machine Learning AI tutorial 2026' },
  { label: 'Watched', query: 'CampusX Nitish Singh' },
];

const HERO_SLIDES = [
  {
    title: 'StudyHub',
    subtitle: 'Learn Better. Score Higher.',
    tagline: 'LEARN • REVISE • PRACTICE • SUCCEED',
    badge: 'Smart Learning. Stronger Tomorrow.',
    resourceIndex: 0,
    gradient: 'from-[#070b18] via-[#132554] to-[#1d4ed8]',
  },
  {
    title: '100 Days of ML',
    subtitle: 'CampusX · Nitish Singh · Complete Playlist',
    tagline: 'WATCH • ANNOTATE • MASTER ML',
    badge: 'Machine Learning · S25AM405PC',
    resourceIndex: 0,
    gradient: 'from-[#0b1024] via-[#1e1b4b] to-[#4f46e5]',
  },
  {
    title: 'Computer Networks',
    subtitle: 'Gate Smashers · Varun Singla · Full Course',
    tagline: 'OSI • TCP/IP • ROUTING • SECURITY',
    badge: 'Computer Networks · S25AM404PC',
    resourceIndex: 1,
    gradient: 'from-[#071324] via-[#0c2d48] to-[#0284c7]',
  },
  {
    title: 'Algorithms & OS',
    subtitle: 'Design & Analysis of Algorithms · Operating Systems',
    tagline: 'DSA • DYNAMIC PROGRAMMING • SCHEDULING',
    badge: 'S25AM403PC · S25AM402PC',
    resourceIndex: 2,
    gradient: 'from-[#100d24] via-[#2e1065] to-[#7c3aed]',
  },
];

export const OverviewPage: React.FC<{ mode?: 'dashboard' | 'explore' | 'trending' }> = ({
  mode = 'dashboard',
}) => {
  const {
    db,
    openInStudio,
    toggleWatchLater,
    watchLater,
    hideFeedItem,
    addCustomFeedCategory,
    setActiveNav,
    setSelectedSubjectId,
  } = useStudyHub();

  const customChips = (db.customFeedCategories || []).map((c) => ({ label: c, query: c }));
  const allChips = [...DEFAULT_CHIPS, ...customChips];

  const initialChip =
    mode === 'trending'
      ? { label: 'Trending CS', query: 'Machine Learning AI 2026 Computer Science' }
      : mode === 'explore'
      ? { label: 'Explore Tech', query: 'Computer Science Engineering Full Course' }
      : allChips[0];

  const [activeChip, setActiveChip] = useState(initialChip);
  const [heroIndex, setHeroIndex] = useState(0);
  const [feedItems, setFeedItems] = useState<YouTubeSearchResult[]>([]);
  const [trendingItems, setTrendingItems] = useState<YouTubeSearchResult[]>([]);
  const [feedContinuation, setFeedContinuation] = useState<string | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedLoadingMore, setFeedLoadingMore] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [newCat, setNewCat] = useState('');

  useEffect(() => {
    setActiveChip(initialChip);
  }, [mode]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFeedLoading(true);
    setFeedContinuation(null);

    Promise.all([
      searchYouTube(activeChip.query, 'all', db.settings.youtubeApiKey),
      mode === 'dashboard'
        ? searchYouTube('AI Agents ChatGPT Machine Learning Tutorial 2026', 'all', db.settings.youtubeApiKey)
        : Promise.resolve({ items: [] as YouTubeSearchResult[], continuationToken: undefined }),
    ]).then(async ([res, trendRes]) => {
      if (cancelled) return;
      let items = res.items.filter((i) => i.type !== 'channel');
      let token = res.continuationToken || null;
      if (items.length < 12 && token) {
        const page2 = await loadMoreYouTube(token);
        if (cancelled) return;
        const seen = new Set(items.map((p) => `${p.type}_${p.id}`));
        const extra = page2.items.filter((i) => i.type !== 'channel' && !seen.has(`${i.type}_${i.id}`));
        items = [...items, ...extra];
        token = page2.continuationToken || null;
      }
      if (items.length === 0) {
        items = db.resources.map((r) => ({
          id: r.playlistId || r.videoId || r.id,
          type: r.type,
          title: r.title,
          channelName: r.channelName,
          thumbnailUrl: r.videoId ? `https://i.ytimg.com/vi/${r.videoId}/hqdefault.jpg` : '',
          videoCount: r.type === 'playlist' ? 'Playlist' : undefined,
          url: r.url,
        }));
      }
      setFeedItems(items);
      setTrendingItems(trendRes.items.filter((i) => i.type !== 'channel').slice(0, 8));
      setFeedContinuation(token);
      setFeedLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeChip, mode, db.settings.youtubeApiKey]);

  const handleLoadMoreFeed = async () => {
    if (!feedContinuation || feedLoadingMore) return;
    setFeedLoadingMore(true);
    const res = await loadMoreYouTube(feedContinuation);
    setFeedLoadingMore(false);
    setFeedItems((prev) => {
      const seen = new Set(prev.map((p) => `${p.type}_${p.id}`));
      const next = res.items.filter((i) => i.type !== 'channel' && !seen.has(`${i.type}_${i.id}`));
      return [...prev, ...next];
    });
    setFeedContinuation(res.continuationToken || null);
  };

  const hiddenSet = new Set(db.hiddenFeedIds || []);
  const visibleRecommended = feedItems.filter((item) => !hiddenSet.has(item.id));
  const visibleTrending = trendingItems.filter((item) => !hiddenSet.has(item.id));
  const lastWatched = db.watchHistory[0];
  const recentSubjects = (db.recentSubjectIds || [])
    .map((id) => db.subjects.find((s) => s.id === id))
    .filter(Boolean);

  const activeSlide = HERO_SLIDES[heroIndex];
  const slideResource = db.resources[activeSlide.resourceIndex] || db.resources[0];

  const renderVideoCard = (item: YouTubeSearchResult) => {
    const inWatchLater = watchLater.some((w) => w.id === item.id);
    return (
      <div key={`${item.type}_${item.id}`} className="group space-y-2.5">
        <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-[var(--border-subtle)]/50">
          <button
            type="button"
            onClick={() =>
              openInStudio({
                videoId: item.type === 'video' ? item.id : undefined,
                playlistId: item.type === 'playlist' ? item.id : undefined,
                title: item.title,
                channelName: item.channelName,
                url: item.url,
              })
            }
            className="w-full h-full block text-left"
          >
            {item.thumbnailUrl ? (
              <img
                loading="lazy"
                src={item.thumbnailUrl}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                <Video className="h-8 w-8" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="h-11 w-11 rounded-full bg-black/75 flex items-center justify-center text-white">
                <Play className="h-5 w-5 fill-white ml-0.5" />
              </div>
            </div>
          </button>

          {/* Watch Later & Hide Quick Actions */}
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              title={inWatchLater ? 'Remove from Watch Later' : 'Watch Later'}
              onClick={() =>
                toggleWatchLater({
                  id: item.id,
                  videoId: item.type === 'video' ? item.id : undefined,
                  playlistId: item.type === 'playlist' ? item.id : undefined,
                  title: item.title,
                  channelName: item.channelName,
                  thumbnailUrl: item.thumbnailUrl,
                  duration: item.duration,
                  url: item.url,
                })
              }
              className={`h-7 w-7 rounded-md flex items-center justify-center text-white ${
                inWatchLater ? 'bg-blue-600' : 'bg-black/80 hover:bg-black'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Hide recommendation"
              onClick={() => hideFeedItem(item.id)}
              className="h-7 w-7 rounded-md bg-black/80 hover:bg-black flex items-center justify-center text-white"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>

          {(item.duration || item.videoCount) && (
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/85 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
              {item.duration || item.videoCount}
            </span>
          )}
          {item.type === 'playlist' && (
            <span className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-black/75 px-2 py-0.5 text-[10px] font-medium uppercase text-white">
              Playlist
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            openInStudio({
              videoId: item.type === 'video' ? item.id : undefined,
              playlistId: item.type === 'playlist' ? item.id : undefined,
              title: item.title,
              channelName: item.channelName,
              url: item.url,
            })
          }
          className="flex gap-3 text-left w-full"
        >
          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
            {item.channelName[0]?.toUpperCase() || 'Y'}
          </div>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)] line-clamp-2 leading-snug group-hover:text-blue-400 transition-colors">
              {item.title}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] truncate">
              {item.channelName}
            </p>
            {item.views && (
              <p className="text-xs text-[var(--text-muted)]">{item.views}</p>
            )}
          </div>
        </button>
      </div>
    );
  };

  return (
    <div className="w-full px-4 sm:px-6 pt-3 pb-10 space-y-6">
      {/* YouTube-Style Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {allChips.map((chip) => {
          const active = activeChip.label === chip.label;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => setActiveChip(chip)}
              className={`shrink-0 h-8 px-3.5 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}

        {addingCat ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newCat.trim()) {
                addCustomFeedCategory(newCat.trim());
                setActiveChip({ label: newCat.trim(), query: newCat.trim() });
                setNewCat('');
              }
              setAddingCat(false);
            }}
            className="flex items-center gap-1 shrink-0"
          >
            <input
              autoFocus
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="Topic..."
              className="h-8 w-28 px-2.5 rounded-lg border border-blue-500 bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAddingCat(true)}
            title="Add custom feed category"
            className="shrink-0 h-8 px-2.5 rounded-lg border border-dashed border-[var(--border-strong)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            Topic
          </button>
        )}
      </div>

      {/* CINEMATIC ADVERTISING HERO BANNER */}
      {mode === 'dashboard' && (
        <section
          className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${activeSlide.gradient} border border-white/15 px-6 sm:px-12 py-5 sm:py-6 flex flex-col justify-between shadow-xl`}
        >
          {/* Ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-28 -bottom-16 h-72 w-72 rounded-full bg-blue-400/25 blur-3xl"
          />

          {/* Left Carousel Arrow */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setHeroIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-black/35 hover:bg-black/60 border border-white/15 text-white items-center justify-center transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Right Carousel Arrow */}
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setHeroIndex((i) => (i + 1) % HERO_SLIDES.length)}
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-black/35 hover:bg-black/60 border border-white/15 text-white items-center justify-center transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 my-auto">
            {/* Hero Left Content */}
            <div className="flex-1 min-w-0 space-y-3.5 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-[11px] font-bold text-amber-300 uppercase tracking-widest">
                {activeSlide.tagline}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                {activeSlide.title}
              </h1>

              <div className="space-y-0.5">
                <p className="text-sm sm:text-base font-semibold text-slate-100">
                  {activeSlide.subtitle}
                </p>
                <p className="text-xs text-blue-200/90">
                  {activeSlide.badge} · <span className="text-amber-300 font-medium">By Mohammed Shakib</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (slideResource) {
                      openInStudio({
                        resourceId: slideResource.id,
                        subjectId: slideResource.subjectId,
                      });
                    } else {
                      setActiveNav('studio');
                    }
                  }}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white hover:bg-slate-100 text-slate-950 text-xs sm:text-sm font-bold shadow-lg transition-transform hover:scale-[1.02]"
                >
                  <Play className="h-4 w-4 fill-slate-950" />
                  Watch Now
                </button>

                <button
                  type="button"
                  onClick={() => setActiveNav('smart_board')}
                  className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold shadow-md transition-colors"
                >
                  Open Smart Board
                </button>

                {lastWatched && (
                  <button
                    type="button"
                    onClick={() =>
                      openInStudio({
                        resourceId: lastWatched.resourceId,
                        subjectId: lastWatched.subjectId,
                        unitId: lastWatched.unitId,
                        lectureIndex: lastWatched.playlistIndex,
                        videoId: lastWatched.videoId,
                      })
                    }
                    className="inline-flex items-center gap-1.5 h-11 px-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-medium backdrop-blur-sm max-w-[240px]"
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Resume: {lastWatched.title}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Hero Right Full-Height Brand Logo Showcase */}
            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden lg:flex flex-col gap-2.5 text-right">
                <span className="inline-flex items-center justify-end gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-sky-200 backdrop-blur-sm">
                  <Laptop className="h-4 w-4 text-amber-300" />
                  Watch Studio
                </span>
                <span className="inline-flex items-center justify-end gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200 backdrop-blur-sm">
                  <Lightbulb className="h-4 w-4 text-amber-300" />
                  AI Study Assistant
                </span>
                <span className="inline-flex items-center justify-end gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-cyan-200 backdrop-blur-sm">
                  <Code2 className="h-4 w-4 text-emerald-300" />
                  Smart Board Pro
                </span>
              </div>

              <div className="h-28 w-28 sm:h-32 sm:w-32 lg:h-36 lg:w-36 rounded-2xl bg-white p-1.5 shadow-2xl ring-2 ring-white/25 flex items-center justify-center shrink-0">
                <img
                  src="/studyhub-logo.jpg"
                  alt="StudyHub — Learn, Revise, Practice, Succeed"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Pagination Dots */}
          <div className="relative z-10 flex items-center justify-center gap-1.5 mt-4 sm:mt-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setHeroIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === heroIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </section>
      )}

      {/* Quick Subject Pills (when recently viewed) */}
      {mode === 'dashboard' && recentSubjects.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">Recent Subjects:</span>
          {recentSubjects.slice(0, 4).map((s) => (
            <button
              key={s!.id}
              type="button"
              onClick={() => {
                setSelectedSubjectId(s!.id);
                setActiveNav('subjects');
              }}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {s!.shortName}
            </button>
          ))}
        </div>
      )}

      {/* RECOMMENDED FOR YOU SECTION */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-6 rounded-md bg-amber-400 flex items-center justify-center">
              <Play className="h-3 w-3 text-slate-950 fill-slate-950 ml-0.5" />
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {mode === 'trending'
                ? 'Trending CS & Engineering'
                : mode === 'explore'
                ? 'Explore Courses & Playlists'
                : 'Recommended for You'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('library')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {feedLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="space-y-2.5">
                <div className="aspect-video rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
                <div className="flex gap-3">
                  <div className="h-9 w-9 rounded-full bg-[var(--bg-elevated)] animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-11/12 rounded bg-[var(--bg-elevated)] animate-pulse" />
                    <div className="h-3 w-2/3 rounded bg-[var(--bg-elevated)] animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7">
            {(mode === 'dashboard' ? visibleRecommended.slice(0, 8) : visibleRecommended).map(
              renderVideoCard
            )}
          </div>
        )}
      </section>

      {/* TRENDING NOW SECTION (on Dashboard) */}
      {mode === 'dashboard' && visibleTrending.length > 0 && !feedLoading && (
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Trending Now
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('trending')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7">
            {visibleTrending.map(renderVideoCard)}
          </div>
        </section>
      )}

      {/* EXTRA RECOMMENDED LECTURES & INFINITE LOAD MORE */}
      {mode === 'dashboard' && visibleRecommended.length > 8 && !feedLoading && (
        <section className="space-y-4 pt-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">More Lectures for You</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7">
            {visibleRecommended.slice(8).map(renderVideoCard)}
          </div>
        </section>
      )}

      {feedContinuation && !feedLoading && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={feedLoadingMore}
            onClick={handleLoadMoreFeed}
            className="h-9 px-6 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-50"
          >
            {feedLoadingMore ? 'Loading more...' : 'Load More Videos'}
          </button>
        </div>
      )}

      <footer className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>StudyHub — Your Personal Learning Universe</span>
        <span>Crafted by <strong className="text-[var(--text-secondary)]">Mohammed Shakib</strong></span>
      </footer>
    </div>
  );
};
