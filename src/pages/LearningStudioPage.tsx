import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark as BookmarkIcon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  Repeat,
  Save,
  Video,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { YouTubePlayer, type YTPlayerInstance } from '../components/studio/YouTubePlayer';
import { fetchPlaylistLecturesWithApiKey } from '../services/youtubeApi';
import { fetchPlaylistLecturesFree, searchYouTube, type YouTubeSearchResult } from '../services/youtubeSearch';
import { getYouTubeExternalUrl, parseYouTubeUrl } from '../utils/youtube';
import { formatDateTime } from '../utils/id';

export const LearningStudioPage: React.FC = () => {
  const {
    db,
    studioTarget,
    openInStudio,
    addResource,
    toggleLectureCompleted,
    addLectureToResource,
    setResourceLectures,
    addNote,
    addBookmark,
    toggleWatchLater,
    watchLater,
    recordWatchProgress,
    setQuickAddOpen,
    setActiveNav,
  } = useStudyHub();

  const [theatreMode, setTheatreMode] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [autoNext, setAutoNext] = useState(true);
  const [loopVideo, setLoopVideo] = useState(false);
  const theatreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') setTheatreMode(false);
      else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        setTheatreMode((v) => !v);
      } else if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const state = playerRef.current?.getPlayerState?.();
        if (state === 1) playerRef.current?.pauseVideo?.();
        else playerRef.current?.playVideo?.();
      } else if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        const cur = playerRef.current?.getCurrentTime?.() || 0;
        playerRef.current?.seekTo?.(Math.max(0, cur - 10), true);
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const cur = playerRef.current?.getCurrentTime?.() || 0;
        playerRef.current?.seekTo?.(cur + 10, true);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        if (playerRef.current?.isMuted?.()) playerRef.current?.unMute?.();
        else playerRef.current?.mute?.();
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setTheatreMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const enterTheatreFullscreen = () => {
    setTheatreMode(true);
    requestAnimationFrame(() => {
      theatreRef.current?.requestFullscreen?.().catch(() => {});
    });
  };

  const exitTheatreFullscreen = () => {
    setTheatreMode(false);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  };
  const [descExpanded, setDescExpanded] = useState(true);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [activeLectureIdx, setActiveLectureIdx] = useState<number>(0);
  const [liveVideoTitle, setLiveVideoTitle] = useState<string>('');
  const [liveVideoId, setLiveVideoId] = useState<string | undefined>(undefined);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteSavedFlash, setNoteSavedFlash] = useState(false);
  const [bookmarkFlash, setBookmarkFlash] = useState(false);
  const [newLectureUrl, setNewLectureUrl] = useState('');
  const [newLectureTitle, setNewLectureTitle] = useState('');
  const [lectureError, setLectureError] = useState('');
  const [syncingApi, setSyncingApi] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [relatedVideos, setRelatedVideos] = useState<YouTubeSearchResult[]>([]);
  const [savedFlash, setSavedFlash] = useState(false);
  const playerRef = useRef<YTPlayerInstance | null>(null);

  const isAdhoc = Boolean(!studioTarget?.resourceId && (studioTarget?.videoId || studioTarget?.playlistId));

  const activeResource = useMemo(() => {
    if (studioTarget?.resourceId) {
      const found = db.resources.find((r) => r.id === studioTarget.resourceId);
      if (found) return found;
    }
    if (isAdhoc && studioTarget) {
      return {
        id: 'adhoc_session',
        type: studioTarget.playlistId ? ('playlist' as const) : ('video' as const),
        title: studioTarget.title || 'YouTube Lecture',
        url:
          studioTarget.url ||
          (studioTarget.playlistId
            ? `https://www.youtube.com/playlist?list=${studioTarget.playlistId}`
            : `https://www.youtube.com/watch?v=${studioTarget.videoId}`),
        playlistId: studioTarget.playlistId,
        videoId: studioTarget.videoId,
        channelName: studioTarget.channelName || 'YouTube',
        instructor: studioTarget.channelName || 'YouTube',
        subjectId: studioTarget.subjectId || db.subjects[0]?.id || '',
        language: 'Hinglish' as const,
        notes: '',
        lectures: [],
        createdAt: new Date().toISOString(),
      };
    }
    return db.resources[0] || null;
  }, [db.resources, db.subjects, isAdhoc, studioTarget]);

  const activeSubject = useMemo(() => {
    if (!activeResource) return db.subjects[0] || null;
    return db.subjects.find((s) => s.id === activeResource.subjectId) || db.subjects[0] || null;
  }, [db.subjects, activeResource]);

  const subjectResources = useMemo(() => {
    if (!activeSubject) return db.resources;
    return db.resources.filter((r) => r.subjectId === activeSubject.id);
  }, [db.resources, activeSubject]);

  useEffect(() => {
    if (studioTarget?.unitId) {
      setSelectedUnitId(studioTarget.unitId);
    } else if (activeSubject?.units[0]) {
      setSelectedUnitId(activeSubject.units[0].id);
    }
    setActiveLectureIdx(studioTarget?.lectureIndex ?? 0);
    setLiveVideoId(studioTarget?.videoId);
    setLiveVideoTitle('');
    setSyncMessage('');
  }, [studioTarget?.resourceId, studioTarget?.unitId, studioTarget?.lectureIndex, studioTarget?.videoId, activeSubject?.id]);

  // Auto-load full playlist lecture list from YouTube (zero API key required!)
  useEffect(() => {
    if (!activeResource?.playlistId || activeResource.id === 'adhoc_session') return;
    if (activeResource.lectures.length > 0) return;
    let cancelled = false;
    fetchPlaylistLecturesFree(activeResource.playlistId).then((lectures) => {
      if (!cancelled && lectures.length > 0) {
        setResourceLectures(activeResource.id, lectures);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeResource?.id, activeResource?.playlistId, activeResource?.lectures.length]);

  // Fetch Up Next related videos for current subject/topic just like YouTube
  useEffect(() => {
    let cancelled = false;
    const query = activeSubject ? `${activeSubject.name} ${activeResource?.channelName || ''}` : 'Computer Science';
    searchYouTube(query, 'video', db.settings.youtubeApiKey).then((res) => {
      if (!cancelled && res.items.length > 0) {
        setRelatedVideos(res.items.slice(0, 8));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeSubject?.id, activeResource?.channelName, db.settings.youtubeApiKey]);

  const activeUnit = activeSubject?.units.find((u) => u.id === selectedUnitId) || activeSubject?.units[0];
  const currentLecture = activeResource?.lectures[activeLectureIdx];

  const effectiveVideoId = currentLecture?.videoId || liveVideoId || activeResource?.videoId;
  const effectivePlaylistId = activeResource?.playlistId;
  const externalUrl = activeResource
    ? getYouTubeExternalUrl({
        videoId: effectiveVideoId,
        playlistId: effectivePlaylistId,
        url: activeResource.url,
      })
    : 'https://www.youtube.com';

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    addNote({
      title:
        noteTitle.trim() ||
        liveVideoTitle ||
        currentLecture?.title ||
        `${activeSubject?.shortName || 'Study'} Lecture Note`,
      content: noteBody.trim(),
      subjectId: activeSubject?.id,
      unitId: activeUnit?.id,
      resourceId: activeResource?.id,
      lectureId: currentLecture?.id,
      tags: [activeSubject?.shortName || 'StudyHub', activeUnit ? `Unit ${activeUnit.number}` : 'Lecture'],
    });
    setNoteTitle('');
    setNoteBody('');
    setNoteSavedFlash(true);
    setTimeout(() => setNoteSavedFlash(false), 2000);
  };

  const handleBookmarkCurrent = () => {
    if (!activeResource) return;
    addBookmark({
      title: liveVideoTitle || currentLecture?.title || activeResource.title,
      url: externalUrl,
      videoId: effectiveVideoId,
      playlistId: effectivePlaylistId,
      resourceId: activeResource.id,
      subjectId: activeSubject?.id,
      unitId: activeUnit?.id,
      note: `Saved from Watch Studio (${activeResource.channelName})`,
    });
    setBookmarkFlash(true);
    setTimeout(() => setBookmarkFlash(false), 2000);
  };

  const handleAddManualLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeResource) return;
    const parsed = parseYouTubeUrl(newLectureUrl);
    if (!parsed.isValid || !parsed.videoId) {
      setLectureError(parsed.error || 'Enter a valid YouTube video URL.');
      return;
    }
    addLectureToResource(activeResource.id, {
      title: newLectureTitle.trim() || `Lecture ${activeResource.lectures.length + 1}`,
      videoId: parsed.videoId,
      playlistIndex: activeResource.lectures.length,
      completed: false,
    });
    setNewLectureUrl('');
    setNewLectureTitle('');
    setLectureError('');
  };

  const handleSyncFromApi = async () => {
    if (!activeResource?.playlistId) return;
    if (!db.settings.youtubeApiKey.trim()) {
      setSyncMessage('Add a free YouTube Data API v3 key in Settings to import all titles.');
      return;
    }
    setSyncingApi(true);
    setSyncMessage('');
    const result = await fetchPlaylistLecturesWithApiKey(
      activeResource.playlistId,
      db.settings.youtubeApiKey
    );
    setSyncingApi(false);
    if (result.error) {
      setSyncMessage(result.error);
      return;
    }
    if (result.lectures.length > 0) {
      setResourceLectures(activeResource.id, result.lectures);
      setSyncMessage(`Imported ${result.lectures.length} lectures.`);
    }
  };

  if (!activeResource) {
    return (
      <div className="p-8 text-center py-20">
        <Video className="h-10 w-10 text-blue-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">No Videos Selected</h2>
        <button
          type="button"
          onClick={() => setQuickAddOpen(true)}
          className="mt-4 inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-blue-600 text-white text-xs font-medium"
        >
          <Plus className="h-4 w-4" />
          Add YouTube Resource
        </button>
      </div>
    );
  }

  const relatedNotes = db.notes.filter(
    (n) => n.resourceId === activeResource.id || (activeSubject && n.subjectId === activeSubject.id)
  );

  return (
    <div className="w-full px-3 sm:px-5 py-3">
      <div
        className={`grid gap-4 items-start ${
          theatreMode ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]'
        }`}
      >
        {/* LEFT MAIN WATCH COLUMN */}
        <div className="min-w-0 space-y-3">
          <div
            ref={theatreRef}
            className={
              theatreMode
                ? 'fixed inset-0 z-50 bg-black flex flex-col p-1.5 sm:p-2 overflow-hidden'
                : 'relative'
            }
          >
            {theatreMode && (
              <div className="flex items-center justify-between gap-3 px-2 pb-2.5 text-white shrink-0">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold truncate">
                    {liveVideoTitle || currentLecture?.title || activeResource.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {activeResource.channelName} · {activeSubject?.shortName}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeResource.lectures.length > 0 && activeLectureIdx > 0) {
                        setActiveLectureIdx((i) => Math.max(0, i - 1));
                      } else {
                        playerRef.current?.previousVideo?.();
                      }
                    }}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        activeResource.lectures.length > 0 &&
                        activeLectureIdx < activeResource.lectures.length - 1
                      ) {
                        setActiveLectureIdx((i) => i + 1);
                      } else {
                        playerRef.current?.nextVideo?.();
                      }
                    }}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={exitTheatreFullscreen}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    Exit Theatre
                  </button>
                </div>
              </div>
            )}

            {!theatreMode && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-r from-blue-600/15 via-violet-600/10 to-cyan-500/15 blur-2xl opacity-70"
              />
            )}

            <div className={theatreMode ? 'relative flex-1 min-h-0 w-full' : 'relative'}>
              <div className={theatreMode ? 'w-full h-full' : 'w-full'}>
                <YouTubePlayer
                  compactFrame={theatreMode}
                  videoId={effectiveVideoId}
                  playlistId={effectivePlaylistId}
                  playlistIndex={activeLectureIdx}
                  playbackRate={playbackRate}
                  loopVideo={loopVideo}
                  externalUrl={externalUrl}
                  onPlayerReady={(p) => {
                    playerRef.current = p;
                  }}
                  onVideoEnded={() => {
                    if (
                      autoNext &&
                      activeResource.lectures.length > 0 &&
                      activeLectureIdx < activeResource.lectures.length - 1
                    ) {
                      setActiveLectureIdx((i) => i + 1);
                    }
                  }}
            onVideoChange={(info) => {
              if (info.title) setLiveVideoTitle(info.title);
              if (info.videoId) setLiveVideoId(info.videoId);
              if (typeof info.playlistIndex === 'number') {
                setActiveLectureIdx(info.playlistIndex);
              }
              if (activeResource) {
                recordWatchProgress(
                  {
                    resourceId: activeResource.id,
                    lectureId: currentLecture?.id,
                    videoId: info.videoId || effectiveVideoId,
                    playlistId: effectivePlaylistId,
                    playlistIndex: info.playlistIndex ?? activeLectureIdx,
                    title: info.title || currentLecture?.title || activeResource.title,
                    subjectId: activeResource.subjectId,
                    unitId: activeUnit?.id,
                    timestampSec: 0,
                  },
                  1
                );
              }
            }}
          />
              </div>
            </div>
          </div>

          {/* Video Title */}
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] leading-snug pt-1">
            {liveVideoTitle || currentLecture?.title || activeResource.title}
          </h1>

          {/* Channel + YouTube Action Pills Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {activeResource.channelName[0]?.toUpperCase() || 'Y'}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {activeResource.channelName}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  {activeResource.instructor} · {activeSubject?.shortName} ({activeSubject?.code})
                </div>
              </div>
            </div>

            {/* Action Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => {
                    if (activeResource.lectures.length > 0 && activeLectureIdx > 0) {
                      setActiveLectureIdx((i) => Math.max(0, i - 1));
                    } else {
                      playerRef.current?.previousVideo?.();
                    }
                  }}
                  className="inline-flex items-center gap-1 h-9 px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <div className="h-5 w-px bg-[var(--border-subtle)]" />
                <button
                  type="button"
                  onClick={() => {
                    if (
                      activeResource.lectures.length > 0 &&
                      activeLectureIdx < activeResource.lectures.length - 1
                    ) {
                      setActiveLectureIdx((i) => i + 1);
                    } else {
                      playerRef.current?.nextVideo?.();
                    }
                  }}
                  className="inline-flex items-center gap-1 h-9 px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {isAdhoc && (
                <button
                  type="button"
                  onClick={() => {
                    const newId = addResource({
                      type: activeResource.type,
                      title: liveVideoTitle || activeResource.title,
                      url: activeResource.url,
                      playlistId: activeResource.playlistId,
                      videoId: activeResource.videoId,
                      channelName: activeResource.channelName,
                      instructor: activeResource.instructor,
                      subjectId: activeSubject?.id || db.subjects[0]?.id || '',
                      unitId: activeUnit?.id,
                      language: 'Hinglish',
                      notes: '',
                      lectures: [],
                    });
                    setSavedFlash(true);
                    setTimeout(() => setSavedFlash(false), 2000);
                    openInStudio({ resourceId: newId, subjectId: activeSubject?.id });
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {savedFlash ? 'Saved!' : `Save to ${activeSubject?.shortName}`}
                </button>
              )}

              {currentLecture && (
                <button
                  type="button"
                  onClick={() => toggleLectureCompleted(activeResource.id, currentLecture.id)}
                  className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-medium transition-colors ${
                    currentLecture.completed
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {currentLecture.completed ? 'Completed' : 'Mark Complete'}
                </button>
              )}

              <button
                type="button"
                onClick={handleBookmarkCurrent}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium transition-colors ${
                  bookmarkFlash
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <BookmarkIcon className="h-3.5 w-3.5" />
                {bookmarkFlash ? 'Bookmarked!' : 'Bookmark'}
              </button>

              <button
                type="button"
                onClick={() =>
                  toggleWatchLater({
                    id: effectiveVideoId || effectivePlaylistId || activeResource.id,
                    videoId: effectiveVideoId,
                    playlistId: effectivePlaylistId,
                    title: liveVideoTitle || currentLecture?.title || activeResource.title,
                    channelName: activeResource.channelName,
                    thumbnailUrl: effectiveVideoId
                      ? `https://i.ytimg.com/vi/${effectiveVideoId}/hqdefault.jpg`
                      : '',
                    url: externalUrl,
                    subjectId: activeSubject?.id,
                  })
                }
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-medium transition-colors ${
                  watchLater.some(
                    (w) => w.id === (effectiveVideoId || effectivePlaylistId || activeResource.id)
                  )
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                Later
              </button>

              <select
                aria-label="Playback speed"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="h-9 px-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
              >
                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => (
                  <option key={r} value={r}>
                    {r}x
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setLoopVideo((v) => !v)}
                title="Loop Video"
                className={`inline-flex items-center gap-1 h-9 px-3 rounded-full text-xs font-medium transition-colors ${
                  loopVideo
                    ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                Loop
              </button>

              <button
                type="button"
                onClick={() => setAutoNext((v) => !v)}
                className={`hidden sm:inline-flex items-center gap-1 h-9 px-3 rounded-full text-xs font-medium transition-colors ${
                  autoNext
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                Auto-Next
              </button>

              <button
                type="button"
                onClick={() => (theatreMode ? exitTheatreFullscreen() : enterTheatreFullscreen())}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                {theatreMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                {theatreMode ? 'Default' : 'Theatre'}
              </button>

              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                YouTube
              </a>
            </div>
          </div>

          {/* YouTube-style Rounded Description + Syllabus Box */}
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {activeSubject?.name} ({activeSubject?.code}) · {activeResource.language}
              </div>
              <button
                type="button"
                onClick={() => setDescExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {descExpanded ? 'Show less' : 'Show syllabus'}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${descExpanded ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {activeResource.notes && (
              <p className="text-xs text-[var(--text-secondary)]">{activeResource.notes}</p>
            )}

            {descExpanded && activeSubject && (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {activeSubject.units.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedUnitId(u.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                        activeUnit?.id === u.id
                          ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Unit {u.number}: {u.title}
                    </button>
                  ))}
                </div>
                {activeUnit && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeUnit.topics.map((t) => (
                      <span
                        key={t.id}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            t.status === 'completed'
                              ? 'bg-emerald-500'
                              : t.status === 'in_progress'
                              ? 'bg-amber-500'
                              : 'bg-slate-400'
                          }`}
                        />
                        {t.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notes Section (YouTube Comments-style layout) */}
          <div className="pt-3 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Lecture Notes ({relatedNotes.length})
              </h2>
              {noteSavedFlash && (
                <span className="text-xs font-medium text-emerald-400">Saved to My Notes</span>
              )}
            </div>

            <form onSubmit={handleSaveQuickNote} className="space-y-2">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title (optional)..."
                className="w-full h-9 px-3 rounded-lg border-b border-[var(--border-subtle)] bg-transparent text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
              />
              <textarea
                rows={2}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Add a study note, formula, or timestamp for this lecture..."
                className="w-full p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Note
                </button>
              </div>
            </form>

            {relatedNotes.length > 0 && (
              <div className="space-y-3 pt-2">
                {relatedNotes.slice(0, 5).map((n) => (
                  <div key={n.id} className="flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue-600/15 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0">
                      N
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {formatDateTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)] whitespace-pre-wrap">
                        {n.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR (Desktop) / BELOW VIDEO (Mobile & Tablet): Playlist + Up Next */}
        {!theatreMode && (
          <aside className="space-y-4">
            {/* Playlist Box */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="p-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {activeResource.title}
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {activeResource.channelName} · {activeSubject?.shortName}
                    </p>
                  </div>
                  {activeResource.playlistId && (
                    <button
                      type="button"
                      disabled={syncingApi}
                      onClick={handleSyncFromApi}
                      title="Sync lecture list via YouTube Data API key"
                      className="h-7 px-2 rounded-md border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 shrink-0"
                    >
                      <RefreshCw className={`h-3 w-3 ${syncingApi ? 'animate-spin' : ''}`} />
                      Sync
                    </button>
                  )}
                </div>

                {/* Subject Switcher */}
                <select
                  aria-label="Switch Subject"
                  value={activeSubject?.id || ''}
                  onChange={(e) => {
                    const subjId = e.target.value;
                    const firstRes = db.resources.find((r) => r.subjectId === subjId);
                    if (firstRes) openInStudio({ resourceId: firstRes.id, subjectId: subjId });
                  }}
                  className="w-full h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)]"
                >
                  {db.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 space-y-3">
                {/* Saved Playlists for this Subject */}
                {subjectResources.length > 1 && (
                  <div className="space-y-1">
                    {subjectResources.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => openInStudio({ resourceId: res.id, subjectId: res.subjectId })}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors ${
                          res.id === activeResource.id
                            ? 'bg-blue-500/15 text-blue-400 font-medium'
                            : 'hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        }`}
                      >
                        {res.title}
                      </button>
                    ))}
                  </div>
                )}

                {syncMessage && (
                  <div className="rounded-lg bg-blue-500/10 p-2 text-[11px] text-blue-400">
                    {syncMessage}{' '}
                    {!db.settings.youtubeApiKey && (
                      <button
                        type="button"
                        onClick={() => setActiveNav('settings')}
                        className="underline font-medium"
                      >
                        Settings
                      </button>
                    )}
                  </div>
                )}

                {activeResource.lectures.length > 0 && (
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {activeResource.lectures.map((lec, idx) => (
                      <div
                        key={lec.id}
                        className={`flex items-center gap-2 p-1.5 rounded-lg text-xs ${
                          idx === activeLectureIdx ? 'bg-[var(--bg-elevated)] font-medium' : 'hover:bg-[var(--bg-elevated)]/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleLectureCompleted(activeResource.id, lec.id)}
                          className={lec.completed ? 'text-emerald-400' : 'text-[var(--text-muted)]'}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveLectureIdx(idx);
                            if (lec.videoId) setLiveVideoId(lec.videoId);
                            else playerRef.current?.playVideoAt?.(idx);
                          }}
                          className="flex-1 text-left truncate text-[var(--text-primary)]"
                        >
                          {idx + 1}. {lec.title}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Add Lecture URL */}
                <form onSubmit={handleAddManualLecture} className="flex gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                  <input
                    type="text"
                    value={newLectureTitle}
                    onChange={(e) => setNewLectureTitle(e.target.value)}
                    placeholder="Title"
                    className="w-24 h-8 px-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={newLectureUrl}
                    onChange={(e) => {
                      setNewLectureUrl(e.target.value);
                      setLectureError('');
                    }}
                    placeholder="Paste video URL..."
                    className="flex-1 min-w-0 h-8 px-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    className="h-8 px-2.5 rounded-md bg-blue-600 text-white text-xs font-medium shrink-0"
                  >
                    Add
                  </button>
                </form>
                {lectureError && <p className="text-[11px] text-rose-400">{lectureError}</p>}
              </div>
            </div>

            {/* Up Next / Related YouTube Feed */}
            {relatedVideos.length > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2.5">
                <div className="text-xs font-semibold text-[var(--text-primary)] px-1">
                  Up Next · Related Lectures
                </div>
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {relatedVideos.map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() =>
                        openInStudio({
                          videoId: vid.id,
                          title: vid.title,
                          channelName: vid.channelName,
                          url: vid.url,
                          subjectId: activeSubject?.id,
                        })
                      }
                      className="w-full flex gap-2.5 text-left rounded-xl p-1.5 hover:bg-[var(--bg-elevated)] transition-colors group"
                    >
                      <div className="relative w-32 sm:w-40 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
                        {vid.thumbnailUrl && (
                          <img
                            src={vid.thumbnailUrl}
                            alt={vid.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {vid.duration && (
                          <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-mono text-white">
                            {vid.duration}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 py-0.5">
                        <div className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2 group-hover:text-blue-400 leading-snug">
                          {vid.title}
                        </div>
                        <div className="mt-1 text-[11px] text-[var(--text-muted)] truncate">
                          {vid.channelName}
                        </div>
                        {vid.views && (
                          <div className="text-[11px] text-[var(--text-muted)]">{vid.views}</div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
