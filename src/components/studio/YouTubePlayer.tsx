import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          width?: string | number;
          height?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayerInstance {
  destroy: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  playVideoAt: (index: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getPlaybackRate: () => number;
  getAvailablePlaybackRates: () => number[];
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setLoop: (loopPlaylists: boolean) => void;
  getPlayerState: () => number;
  getPlaylistIndex: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoData: () => { video_id?: string; title?: string; author?: string };
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      resolve();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

interface YouTubePlayerProps {
  videoId?: string;
  playlistId?: string;
  playlistIndex?: number;
  startSeconds?: number;
  playbackRate?: number;
  loopVideo?: boolean;
  externalUrl: string;
  compactFrame?: boolean;
  onPlayerReady?: (player: YTPlayerInstance) => void;
  onVideoChange?: (info: { videoId?: string; title?: string; playlistIndex?: number }) => void;
  onVideoEnded?: () => void;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({
  videoId,
  playlistId,
  playlistIndex = 0,
  startSeconds = 0,
  playbackRate = 1,
  loopVideo = false,
  externalUrl,
  compactFrame = false,
  onPlayerReady,
  onVideoChange,
  onVideoEnded,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [reloadNonce, setReloadNonce] = useState(0);

  // Keep latest callbacks in refs so player doesn't re-mount on callback changes
  const callbacksRef = useRef({ onPlayerReady, onVideoChange, onVideoEnded });
  callbacksRef.current = { onPlayerReady, onVideoChange, onVideoEnded };

  useEffect(() => {
    try {
      playerRef.current?.setPlaybackRate?.(playbackRate);
    } catch {
      // ignore
    }
  }, [playbackRate]);

  useEffect(() => {
    try {
      playerRef.current?.setLoop?.(loopVideo);
    } catch {
      // ignore
    }
  }, [loopVideo]);

  useEffect(() => {
    let cancelled = false;
    setErrorMsg('');

    if (!videoId && !playlistId) {
      setStatus('error');
      setErrorMsg('No valid YouTube video or playlist ID provided.');
      return;
    }

    setStatus('loading');

    loadYouTubeIframeAPI().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      containerRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      mountEl.style.width = '100%';
      mountEl.style.height = '100%';
      containerRef.current.appendChild(mountEl);

      const playerVars: Record<string, string | number> = {
        enablejsapi: 1,
        rel: 0,
        modestbranding: 1,
        origin: window.location.origin,
      };
      if (startSeconds > 0) playerVars.start = Math.floor(startSeconds);
      if (loopVideo && videoId) {
        playerVars.loop = 1;
        playerVars.playlist = videoId;
      }

      if (videoId) {
        if (playlistId && !loopVideo) playerVars.list = playlistId;
        if (playlistIndex > 0) playerVars.index = playlistIndex;
      } else if (playlistId) {
        playerVars.listType = 'playlist';
        playerVars.list = playlistId;
        if (playlistIndex > 0) playerVars.index = playlistIndex;
      }

      const options: ConstructorParameters<NonNullable<Window['YT']>['Player']>[1] = {
        width: '100%',
        height: '100%',
        playerVars,
        events: {
          onReady: (event) => {
            if (cancelled) return;
            setStatus('ready');
            try {
              if (playbackRate !== 1) event.target.setPlaybackRate?.(playbackRate);
              if (loopVideo) event.target.setLoop?.(true);
              const savedVol = localStorage.getItem('studyhub_player_vol');
              if (savedVol) event.target.setVolume?.(Number(savedVol));
            } catch {
              // ignore
            }
            callbacksRef.current.onPlayerReady?.(event.target);
          },
          onStateChange: (event) => {
            if (cancelled) return;
            try {
              if (event.data === 0) {
                if (loopVideo && videoId) {
                  event.target.seekTo?.(0, true);
                  event.target.playVideo?.();
                } else {
                  callbacksRef.current.onVideoEnded?.();
                }
              }
              const data = event.target.getVideoData?.() || {};
              const idx = event.target.getPlaylistIndex?.();
              if ('mediaSession' in navigator && data.title) {
                navigator.mediaSession.metadata = new MediaMetadata({
                  title: data.title,
                  artist: data.author || 'StudyHub',
                  album: 'StudyHub Watch Studio',
                });
              }
              callbacksRef.current.onVideoChange?.({
                videoId: data.video_id,
                title: data.title,
                playlistIndex: typeof idx === 'number' && idx >= 0 ? idx : undefined,
              });
            } catch {
              // ignore
            }
          },
          onError: (event) => {
            if (cancelled) return;
            setStatus('error');
            const code = event.data;
            if (code === 101 || code === 150) {
              setErrorMsg('The creator has disabled embedding for this video on external sites.');
            } else if (code === 100) {
              setErrorMsg('This video is unavailable, private, or removed.');
            } else {
              setErrorMsg('YouTube player could not load this video right now.');
            }
          },
        },
      };

      if (videoId) {
        options.videoId = videoId;
      }

      const player = new window.YT.Player(mountEl, options);
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [videoId, playlistId, playlistIndex, startSeconds, reloadNonce]);

  return (
    <div
      className={
        compactFrame
          ? 'relative w-full h-full overflow-hidden bg-black'
          : 'relative w-full aspect-video max-h-[calc(100vh-12.5rem)] rounded-xl border border-[var(--border-subtle)] shadow-lg overflow-hidden bg-black'
      }
    >
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0c0f17]/80">
          <div className="h-10 w-10 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin" />
          <p className="mt-3 text-xs font-medium text-slate-400">Loading YouTube Studio Player...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#0c0f17]">
          <div className="h-11 w-11 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h4 className="text-sm font-semibold text-white">Playback Unavailable in Embed</h4>
          <p className="mt-1 max-w-md text-xs text-slate-400">{errorMsg}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 h-8.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Watch on YouTube
            </a>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3 h-8.5 rounded-lg border border-white/15 text-xs font-medium text-slate-300 hover:bg-white/5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
