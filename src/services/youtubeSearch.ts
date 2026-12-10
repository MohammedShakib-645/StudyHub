import type { LectureItem } from '../types/studyhub';
import { createId } from '../utils/id';

export interface YouTubeSearchResult {
  id: string;
  type: 'video' | 'playlist' | 'channel';
  title: string;
  channelName: string;
  thumbnailUrl: string;
  duration?: string;
  views?: string;
  videoCount?: string;
  subscriberCount?: string;
  description?: string;
  url: string;
}

export interface YouTubeSearchResponse {
  items: YouTubeSearchResult[];
  continuationToken?: string | null;
  error?: string;
}

export function getEffectiveYouTubeApiKey(userKey?: string): string {
  const fromUser = userKey?.trim() || '';
  if (fromUser) return fromUser;
  const fromEnv = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim() || '';
  return fromEnv;
}

export async function searchYouTube(
  query: string,
  filter: 'all' | 'video' | 'playlist' | 'channel' = 'all',
  apiKey?: string
): Promise<YouTubeSearchResponse> {
  const q = query.trim();
  if (!q) return { items: [] };
  const effectiveKey = getEffectiveYouTubeApiKey(apiKey);

  try {
    const res = await fetch(
      `/api/youtube/search?q=${encodeURIComponent(q)}&filter=${encodeURIComponent(filter)}`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.items) && data.items.length > 0) {
        return { items: data.items, continuationToken: data.continuationToken || null };
      }
      if (data.error && !effectiveKey) {
        return { items: [], error: data.error };
      }
    }
  } catch {
    // Fall through to API key if provided
  }

  if (effectiveKey) {
    try {
      const params = new URLSearchParams({
        part: 'snippet',
        maxResults: '25',
        q,
        key: effectiveKey,
      });
      if (filter === 'video') params.set('type', 'video');
      else if (filter === 'playlist') params.set('type', 'playlist');
      else if (filter === 'channel') params.set('type', 'channel');
      else params.set('type', 'video,playlist,channel');

      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return {
          items: [],
          error: err?.error?.message || `YouTube API error (HTTP ${res.status})`,
        };
      }
      const data = await res.json();
      const items: YouTubeSearchResult[] = (data.items || []).map(
        (item: {
          id?: { kind?: string; videoId?: string; playlistId?: string; channelId?: string };
          snippet?: {
            title?: string;
            channelTitle?: string;
            description?: string;
            thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
          };
        }) => {
          const isPlaylist = item.id?.kind === 'youtube#playlist' || Boolean(item.id?.playlistId);
          const isChannel = item.id?.kind === 'youtube#channel' || Boolean(item.id?.channelId);
          const id = isChannel
            ? item.id?.channelId || ''
            : isPlaylist
            ? item.id?.playlistId || ''
            : item.id?.videoId || '';
          const type: YouTubeSearchResult['type'] = isChannel
            ? 'channel'
            : isPlaylist
            ? 'playlist'
            : 'video';
          return {
            id,
            type,
            title: item.snippet?.title || 'YouTube Result',
            channelName: item.snippet?.channelTitle || item.snippet?.title || 'YouTube',
            description: item.snippet?.description,
            thumbnailUrl:
              item.snippet?.thumbnails?.high?.url ||
              item.snippet?.thumbnails?.medium?.url ||
              (id && type === 'video' ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ''),
            url:
              type === 'channel'
                ? `https://www.youtube.com/channel/${id}`
                : type === 'playlist'
                ? `https://www.youtube.com/playlist?list=${id}`
                : `https://www.youtube.com/watch?v=${id}`,
          };
        }
      );
      return { items };
    } catch (err) {
      return {
        items: [],
        error: err instanceof Error ? err.message : 'Network error searching YouTube.',
      };
    }
  }

  return {
    items: [],
    error: 'YouTube search returned no results. Try another query or add a YouTube API key in Settings.',
  };
}

export async function loadMoreYouTube(continuationToken: string): Promise<YouTubeSearchResponse> {
  if (!continuationToken) return { items: [] };
  try {
    const res = await fetch(
      `/api/youtube/search?continuation=${encodeURIComponent(continuationToken)}`
    );
    if (!res.ok) return { items: [] };
    const data = await res.json();
    return {
      items: Array.isArray(data.items) ? data.items : [],
      continuationToken: data.continuationToken || null,
    };
  } catch {
    return { items: [] };
  }
}

export async function getYouTubeSuggestions(query: string): Promise<string[]> {
  if (!query.trim()) return [];
  try {
    const res = await fetch(`/api/youtube/suggest?q=${encodeURIComponent(query.trim())}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.suggestions) ? data.suggestions : [];
  } catch {
    return [];
  }
}

export async function fetchPlaylistLecturesFree(playlistId: string): Promise<LectureItem[]> {
  if (!playlistId) return [];
  try {
    const res = await fetch(`/api/youtube/playlist?list=${encodeURIComponent(playlistId)}`);
    if (!res.ok) return [];
    const data = await res.json();
    const raw = Array.isArray(data.lectures) ? data.lectures : [];
    return raw.map((item: { videoId: string; title: string; duration?: string }, idx: number) => ({
      id: createId('lec'),
      title: item.title,
      videoId: item.videoId,
      playlistIndex: idx,
      duration: item.duration,
      completed: false,
      lastPositionSec: 0,
    }));
  } catch {
    return [];
  }
}
