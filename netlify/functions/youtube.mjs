const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

function extractText(node) {
  if (!node || typeof node !== 'object') return '';
  if (typeof node.simpleText === 'string') return node.simpleText;
  if (typeof node.content === 'string') return node.content;
  if (Array.isArray(node.runs)) {
    return node.runs.map((r) => (r && typeof r === 'object' ? String(r.text || '') : '')).join('');
  }
  return '';
}

function extractYtInitialData(html) {
  const marker = 'var ytInitialData';
  const idx = html.indexOf(marker);
  if (idx < 0) return null;
  const braceStart = html.indexOf('{', idx);
  if (braceStart < 0) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = braceStart; i < html.length; i++) {
    const ch = html[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\') {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(braceStart, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function findContinuationToken(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findContinuationToken(item);
      if (found) return found;
    }
    return null;
  }
  if (node.continuationCommand && typeof node.continuationCommand === 'object') {
    if (typeof node.continuationCommand.token === 'string' && node.continuationCommand.token) {
      return node.continuationCommand.token;
    }
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === 'object') {
      const found = findContinuationToken(val);
      if (found) return found;
    }
  }
  return null;
}

function collectRenderers(node, results, seen) {
  if (!node || typeof node !== 'object' || results.length >= 60) return;
  if (Array.isArray(node)) {
    for (const item of node) collectRenderers(item, results, seen);
    return;
  }

  if (node.videoRenderer && typeof node.videoRenderer === 'object') {
    const v = node.videoRenderer;
    const videoId = typeof v.videoId === 'string' ? v.videoId : '';
    if (videoId && !seen.has(`v_${videoId}`)) {
      seen.add(`v_${videoId}`);
      const thumbs = v.thumbnail?.thumbnails || [];
      const thumb = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      results.push({
        id: videoId,
        type: 'video',
        title: extractText(v.title) || 'YouTube Video',
        channelName: extractText(v.ownerText) || extractText(v.longBylineText) || 'YouTube',
        thumbnailUrl: thumb,
        duration: extractText(v.lengthText) || undefined,
        views: extractText(v.shortViewCountText) || undefined,
        url: `https://www.youtube.com/watch?v=${videoId}`,
      });
    }
    return;
  }

  if (node.playlistRenderer && typeof node.playlistRenderer === 'object') {
    const p = node.playlistRenderer;
    const playlistId = typeof p.playlistId === 'string' ? p.playlistId : '';
    if (playlistId && !seen.has(`p_${playlistId}`)) {
      seen.add(`p_${playlistId}`);
      const thumbs = p.thumbnails?.[0]?.thumbnails || [];
      const thumb = thumbs[thumbs.length - 1]?.url || '';
      results.push({
        id: playlistId,
        type: 'playlist',
        title: extractText(p.title) || 'YouTube Playlist',
        channelName: extractText(p.shortBylineText) || extractText(p.longBylineText) || 'YouTube',
        thumbnailUrl: thumb,
        videoCount: extractText(p.videoCountText) || String(p.videoCount || ''),
        url: `https://www.youtube.com/playlist?list=${playlistId}`,
      });
    }
    return;
  }

  if (node.channelRenderer && typeof node.channelRenderer === 'object') {
    const c = node.channelRenderer;
    const channelId = typeof c.channelId === 'string' ? c.channelId : '';
    if (channelId && !seen.has(`c_${channelId}`)) {
      seen.add(`c_${channelId}`);
      const thumbs = c.thumbnail?.thumbnails || [];
      let thumb = thumbs[thumbs.length - 1]?.url || '';
      if (thumb.startsWith('//')) thumb = `https:${thumb}`;
      const title = extractText(c.title) || 'YouTube Channel';
      const navUrl = c.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || `/channel/${channelId}`;
      results.push({
        id: channelId,
        type: 'channel',
        title,
        channelName: title,
        thumbnailUrl: thumb,
        subscriberCount: extractText(c.subscriberCountText) || extractText(c.videoCountText) || undefined,
        description: extractText(c.descriptionSnippet) || undefined,
        url: `https://www.youtube.com${navUrl}`,
      });
    }
    return;
  }

  if (node.lockupViewModel && typeof node.lockupViewModel === 'object') {
    const l = node.lockupViewModel;
    const contentId = typeof l.contentId === 'string' ? l.contentId : '';
    const contentType = typeof l.contentType === 'string' ? l.contentType : '';
    if (contentId && (contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST' || contentType === 'LOCKUP_CONTENT_TYPE_VIDEO')) {
      const isPlaylist = contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST';
      const key = `${isPlaylist ? 'p' : 'v'}_${contentId}`;
      if (!seen.has(key)) {
        seen.add(key);
        const title = extractText(l.metadata?.lockupMetadataViewModel?.title) || (isPlaylist ? 'YouTube Playlist' : 'YouTube Video');
        const sources =
          l.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.image?.sources ||
          l.contentImage?.thumbnailViewModel?.image?.sources ||
          [];
        const thumb = sources[sources.length - 1]?.url || (!isPlaylist ? `https://i.ytimg.com/vi/${contentId}/hqdefault.jpg` : '');
        results.push({
          id: contentId,
          type: isPlaylist ? 'playlist' : 'video',
          title,
          channelName: 'YouTube',
          thumbnailUrl: thumb,
          url: isPlaylist
            ? `https://www.youtube.com/playlist?list=${contentId}`
            : `https://www.youtube.com/watch?v=${contentId}`,
        });
      }
    }
    return;
  }

  for (const val of Object.values(node)) {
    if (val && typeof val === 'object') {
      collectRenderers(val, results, seen);
    }
  }
}

function collectPlaylistVideos(node, videos, seen) {
  if (!node || typeof node !== 'object' || videos.length >= 200) return;
  if (Array.isArray(node)) {
    for (const item of node) collectPlaylistVideos(item, videos, seen);
    return;
  }
  const pv = node.playlistVideoRenderer || node.playlistPanelVideoRenderer;
  if (pv && typeof pv === 'object') {
    const videoId = typeof pv.videoId === 'string' ? pv.videoId : '';
    if (videoId && !seen.has(videoId)) {
      seen.add(videoId);
      videos.push({
        videoId,
        title: extractText(pv.title) || `Lecture ${videos.length + 1}`,
        duration: extractText(pv.lengthText) || undefined,
      });
    }
    return;
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === 'object') {
      collectPlaylistVideos(val, videos, seen);
    }
  }
}

export async function handler(event) {
  const path = event.path || '';
  const params = event.queryStringParameters || {};
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    if (path.endsWith('/suggest')) {
      const q = (params.q || '').trim();
      if (!q) return { statusCode: 200, headers, body: JSON.stringify({ suggestions: [] }) };
      const resp = await fetch(
        `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(q)}`,
        { headers: YT_HEADERS }
      );
      const json = await resp.json();
      const suggestions = Array.isArray(json?.[1]) ? json[1].slice(0, 8) : [];
      return { statusCode: 200, headers, body: JSON.stringify({ suggestions }) };
    }

    if (path.endsWith('/playlist')) {
      const listId = (params.list || '').trim();
      if (!listId) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing list', lectures: [] }) };

      const resp = await fetch(`https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`, {
        headers: YT_HEADERS,
      });
      const html = resp.ok ? await resp.text() : '';
      const data = html ? extractYtInitialData(html) : null;
      const videos = [];
      const seen = new Set();
      if (data) collectPlaylistVideos(data, videos, seen);

      if (videos.length === 0) {
        const nextRes = await fetch('https://www.youtube.com/youtubei/v1/next?prettyPrint=false', {
          method: 'POST',
          headers: { ...YT_HEADERS, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            context: { client: { clientName: 'WEB', clientVersion: '2.20240501.00.00' } },
            playlistId: listId,
          }),
        });
        if (nextRes.ok) {
          const nextData = await nextRes.json();
          collectPlaylistVideos(nextData, videos, seen);
        }
      }

      return { statusCode: 200, headers, body: JSON.stringify({ lectures: videos }) };
    }

    // Default: /api/youtube/search
    const continuation = (params.continuation || '').trim();
    if (continuation) {
      const apiRes = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
        method: 'POST',
        headers: { ...YT_HEADERS, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: { client: { clientName: 'WEB', clientVersion: '2.20240501.00.00' } },
          continuation,
        }),
      });
      const data = await apiRes.json();
      const items = [];
      collectRenderers(data, items, new Set());
      const nextToken = findContinuationToken(data);
      return { statusCode: 200, headers, body: JSON.stringify({ items, continuationToken: nextToken }) };
    }

    const q = (params.q || '').trim();
    const filter = params.filter || 'all';
    if (!q) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing q', items: [] }) };

    const spParam =
      filter === 'playlist'
        ? '&sp=EgIQAw%253D%253D'
        : filter === 'video'
        ? '&sp=EgIQAQ%253D%253D'
        : filter === 'channel'
        ? '&sp=EgIQAg%253D%253D'
        : '';
    const response = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}${spParam}`,
      { headers: YT_HEADERS }
    );
    const html = await response.text();
    const data = extractYtInitialData(html);
    if (!data) return { statusCode: 500, headers, body: JSON.stringify({ error: 'Parse error', items: [] }) };

    const items = [];
    collectRenderers(data, items, new Set());
    const continuationToken = findContinuationToken(data);
    return { statusCode: 200, headers, body: JSON.stringify({ items, continuationToken }) };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err instanceof Error ? err.message : 'Serverless error', items: [] }),
    };
  }
}
