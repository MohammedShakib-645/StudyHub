export interface ParsedYouTubeUrl {
  isValid: boolean;
  type: 'playlist' | 'video' | null;
  videoId?: string;
  playlistId?: string;
  canonicalUrl?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  error?: string;
}

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { isValid: false, type: null, error: 'Please enter a YouTube URL.' };
  }

  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return { isValid: false, type: null, error: 'Invalid URL format.' };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const allowedHosts = ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'youtube-nocookie.com'];
  if (!allowedHosts.includes(host)) {
    return { isValid: false, type: null, error: 'URL must be from youtube.com or youtu.be.' };
  }

  let videoId: string | undefined;
  let playlistId: string | undefined;

  const listParam = parsed.searchParams.get('list');
  if (listParam && PLAYLIST_ID_REGEX.test(listParam)) {
    playlistId = listParam;
  }

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    if (seg && VIDEO_ID_REGEX.test(seg)) {
      videoId = seg;
    }
  } else {
    const vParam = parsed.searchParams.get('v');
    if (vParam && VIDEO_ID_REGEX.test(vParam)) {
      videoId = vParam;
    } else {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        if (VIDEO_ID_REGEX.test(parts[1])) {
          videoId = parts[1];
        }
      }
    }
  }

  if (playlistId && !videoId) {
    return {
      isValid: true,
      type: 'playlist',
      playlistId,
      canonicalUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${playlistId}`,
    };
  }

  if (videoId) {
    return {
      isValid: true,
      type: playlistId ? 'playlist' : 'video',
      videoId,
      playlistId,
      canonicalUrl: playlistId
        ? `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`
        : `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: playlistId
        ? `https://www.youtube.com/embed/${videoId}?list=${playlistId}`
        : `https://www.youtube.com/embed/${videoId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  }

  return {
    isValid: false,
    type: null,
    error: 'Could not extract a valid YouTube video or playlist ID from this URL.',
  };
}

export function getYouTubeExternalUrl(resource: { videoId?: string; playlistId?: string; url: string }): string {
  if (resource.videoId && resource.playlistId) {
    return `https://www.youtube.com/watch?v=${resource.videoId}&list=${resource.playlistId}`;
  }
  if (resource.playlistId) {
    return `https://www.youtube.com/playlist?list=${resource.playlistId}`;
  }
  if (resource.videoId) {
    return `https://www.youtube.com/watch?v=${resource.videoId}`;
  }
  return resource.url;
}
