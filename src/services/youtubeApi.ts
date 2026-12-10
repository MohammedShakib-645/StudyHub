import type { LectureItem } from '../types/studyhub';
import { createId } from '../utils/id';
import { getEffectiveYouTubeApiKey } from './youtubeSearch';

export interface YouTubePlaylistFetchResult {
  lectures: LectureItem[];
  error?: string;
}

export async function fetchPlaylistLecturesWithApiKey(
  playlistId: string,
  apiKey: string
): Promise<YouTubePlaylistFetchResult> {
  const effectiveKey = getEffectiveYouTubeApiKey(apiKey);
  if (!effectiveKey) {
    return { lectures: [], error: 'No YouTube Data API key configured.' };
  }

  const lectures: LectureItem[] = [];
  let pageToken = '';
  let pages = 0;

  try {
    do {
      const params = new URLSearchParams({
        part: 'snippet,contentDetails',
        maxResults: '50',
        playlistId,
        key: effectiveKey,
      });
      if (pageToken) params.set('pageToken', pageToken);

      const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const msg = errBody?.error?.message || `YouTube API returned HTTP ${res.status}`;
        return { lectures, error: msg };
      }
      const data = await res.json();
      const items = Array.isArray(data.items) ? data.items : [];
      for (const item of items) {
        const videoId = item?.contentDetails?.videoId || item?.snippet?.resourceId?.videoId;
        const title = item?.snippet?.title || `Lecture ${lectures.length + 1}`;
        if (videoId && title !== 'Private video' && title !== 'Deleted video') {
          lectures.push({
            id: createId('lec'),
            title,
            videoId,
            playlistIndex: lectures.length,
            completed: false,
            lastPositionSec: 0,
          });
        }
      }
      pageToken = data.nextPageToken || '';
      pages += 1;
    } while (pageToken && pages < 5);

    return { lectures };
  } catch (err) {
    return {
      lectures,
      error: err instanceof Error ? err.message : 'Network error while fetching playlist items.',
    };
  }
}
