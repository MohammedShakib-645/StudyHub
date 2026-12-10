import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

interface SearchItem {
  id: string
  type: 'video' | 'playlist' | 'channel'
  title: string
  channelName: string
  thumbnailUrl: string
  duration?: string
  views?: string
  videoCount?: string
  subscriberCount?: string
  description?: string
  url: string
}

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
}

function extractText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const obj = node as Record<string, unknown>
  if (typeof obj.simpleText === 'string') return obj.simpleText
  if (typeof obj.content === 'string') return obj.content
  if (Array.isArray(obj.runs)) {
    return obj.runs
      .map((r) => (r && typeof r === 'object' ? String((r as Record<string, unknown>).text || '') : ''))
      .join('')
  }
  return ''
}

function extractYtInitialData(html: string): unknown | null {
  const marker = 'var ytInitialData'
  const idx = html.indexOf(marker)
  if (idx < 0) return null
  const braceStart = html.indexOf('{', idx)
  if (braceStart < 0) return null
  let depth = 0
  let inString = false
  let escape = false
  for (let i = braceStart; i < html.length; i++) {
    const ch = html[i]
    if (escape) {
      escape = false
      continue
    }
    if (ch === '\\') {
      escape = true
      continue
    }
    if (ch === '"') {
      inString = !inString
      continue
    }
    if (!inString) {
      if (ch === '{') depth++
      else if (ch === '}') {
        depth--
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(braceStart, i + 1))
          } catch {
            return null
          }
        }
      }
    }
  }
  return null
}

function findContinuationToken(node: unknown): string | null {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findContinuationToken(item)
      if (found) return found
    }
    return null
  }
  const obj = node as Record<string, unknown>
  if (obj.continuationCommand && typeof obj.continuationCommand === 'object') {
    const token = (obj.continuationCommand as Record<string, unknown>).token
    if (typeof token === 'string' && token) return token
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      const found = findContinuationToken(val)
      if (found) return found
    }
  }
  return null
}

function collectRenderers(node: unknown, results: SearchItem[], seen: Set<string>) {
  if (!node || typeof node !== 'object' || results.length >= 60) return
  if (Array.isArray(node)) {
    for (const item of node) collectRenderers(item, results, seen)
    return
  }

  const obj = node as Record<string, unknown>

  if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
    const v = obj.videoRenderer as Record<string, unknown>
    const videoId = typeof v.videoId === 'string' ? v.videoId : ''
    if (videoId && !seen.has(`v_${videoId}`)) {
      seen.add(`v_${videoId}`)
      const thumbs = (v.thumbnail as { thumbnails?: { url?: string }[] } | undefined)?.thumbnails || []
      const thumb = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
      results.push({
        id: videoId,
        type: 'video',
        title: extractText(v.title) || 'YouTube Video',
        channelName: extractText(v.ownerText) || extractText(v.longBylineText) || 'YouTube',
        thumbnailUrl: thumb,
        duration: extractText(v.lengthText) || undefined,
        views: extractText(v.shortViewCountText) || undefined,
        url: `https://www.youtube.com/watch?v=${videoId}`,
      })
    }
    return
  }

  if (obj.playlistRenderer && typeof obj.playlistRenderer === 'object') {
    const p = obj.playlistRenderer as Record<string, unknown>
    const playlistId = typeof p.playlistId === 'string' ? p.playlistId : ''
    if (playlistId && !seen.has(`p_${playlistId}`)) {
      seen.add(`p_${playlistId}`)
      const thumbs = (p.thumbnails as { thumbnails?: { url?: string }[] }[] | undefined)?.[0]?.thumbnails || []
      const thumb = thumbs[thumbs.length - 1]?.url || ''
      results.push({
        id: playlistId,
        type: 'playlist',
        title: extractText(p.title) || 'YouTube Playlist',
        channelName: extractText(p.shortBylineText) || extractText(p.longBylineText) || 'YouTube',
        thumbnailUrl: thumb,
        videoCount: extractText(p.videoCountText) || String(p.videoCount || ''),
        url: `https://www.youtube.com/playlist?list=${playlistId}`,
      })
    }
    return
  }

  if (obj.channelRenderer && typeof obj.channelRenderer === 'object') {
    const c = obj.channelRenderer as Record<string, unknown>
    const channelId = typeof c.channelId === 'string' ? c.channelId : ''
    if (channelId && !seen.has(`c_${channelId}`)) {
      seen.add(`c_${channelId}`)
      const thumbs = (c.thumbnail as { thumbnails?: { url?: string }[] } | undefined)?.thumbnails || []
      let thumb = thumbs[thumbs.length - 1]?.url || ''
      if (thumb.startsWith('//')) thumb = `https:${thumb}`
      const title = extractText(c.title) || 'YouTube Channel'
      const navUrl =
        ((c.navigationEndpoint as { commandMetadata?: { webCommandMetadata?: { url?: string } } } | undefined)
          ?.commandMetadata?.webCommandMetadata?.url) || `/channel/${channelId}`
      results.push({
        id: channelId,
        type: 'channel',
        title,
        channelName: title,
        thumbnailUrl: thumb,
        subscriberCount: extractText(c.subscriberCountText) || extractText(c.videoCountText) || undefined,
        description: extractText(c.descriptionSnippet) || undefined,
        url: `https://www.youtube.com${navUrl}`,
      })
    }
    return
  }

  if (obj.lockupViewModel && typeof obj.lockupViewModel === 'object') {
    const l = obj.lockupViewModel as Record<string, unknown>
    const contentId = typeof l.contentId === 'string' ? l.contentId : ''
    const contentType = typeof l.contentType === 'string' ? l.contentType : ''
    if (contentId && (contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST' || contentType === 'LOCKUP_CONTENT_TYPE_VIDEO')) {
      const isPlaylist = contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST'
      const key = `${isPlaylist ? 'p' : 'v'}_${contentId}`
      if (!seen.has(key)) {
        seen.add(key)
        const meta = l.metadata as { lockupMetadataViewModel?: { title?: unknown } } | undefined
        const title = extractText(meta?.lockupMetadataViewModel?.title) || (isPlaylist ? 'YouTube Playlist' : 'YouTube Video')
        const imgObj = l.contentImage as {
          collectionThumbnailViewModel?: { primaryThumbnail?: { thumbnailViewModel?: { image?: { sources?: { url?: string }[] } } } }
          thumbnailViewModel?: { image?: { sources?: { url?: string }[] } }
        } | undefined
        const sources =
          imgObj?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.image?.sources ||
          imgObj?.thumbnailViewModel?.image?.sources ||
          []
        const thumb = sources[sources.length - 1]?.url || (!isPlaylist ? `https://i.ytimg.com/vi/${contentId}/hqdefault.jpg` : '')
        results.push({
          id: contentId,
          type: isPlaylist ? 'playlist' : 'video',
          title,
          channelName: 'YouTube',
          thumbnailUrl: thumb,
          url: isPlaylist
            ? `https://www.youtube.com/playlist?list=${contentId}`
            : `https://www.youtube.com/watch?v=${contentId}`,
        })
      }
    }
    return
  }

  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      collectRenderers(val, results, seen)
    }
  }
}

function collectPlaylistVideos(node: unknown, videos: { videoId: string; title: string; duration?: string }[], seen: Set<string>) {
  if (!node || typeof node !== 'object' || videos.length >= 200) return
  if (Array.isArray(node)) {
    for (const item of node) collectPlaylistVideos(item, videos, seen)
    return
  }
  const obj = node as Record<string, unknown>
  const pv = (obj.playlistVideoRenderer || obj.playlistPanelVideoRenderer) as Record<string, unknown> | undefined
  if (pv && typeof pv === 'object') {
    const videoId = typeof pv.videoId === 'string' ? pv.videoId : ''
    if (videoId && !seen.has(videoId)) {
      seen.add(videoId)
      videos.push({
        videoId,
        title: extractText(pv.title) || `Lecture ${videos.length + 1}`,
        duration: extractText(pv.lengthText) || undefined,
      })
    }
    return
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      collectPlaylistVideos(val, videos, seen)
    }
  }
}

function youtubePlugin(): Plugin {
  return {
    name: 'studyhub-youtube-connector',
    configureServer(server) {
      // 1. Live YouTube Search + Pagination (continuationToken)
      server.middlewares.use('/api/youtube/search', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost')
          const q = (url.searchParams.get('q') || '').trim()
          const filter = url.searchParams.get('filter') || 'all'
          const continuation = (url.searchParams.get('continuation') || '').trim()

          if (continuation) {
            const apiRes = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
              method: 'POST',
              headers: { ...YT_HEADERS, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                context: {
                  client: { clientName: 'WEB', clientVersion: '2.20240501.00.00' },
                },
                continuation,
              }),
            })
            if (!apiRes.ok) throw new Error(`YouTube continuation HTTP ${apiRes.status}`)
            const data = await apiRes.json()
            const items: SearchItem[] = []
            collectRenderers(data, items, new Set())
            const nextToken = findContinuationToken(data)
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ items, continuationToken: nextToken }))
            return
          }

          if (!q) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Missing search query q', items: [] }))
            return
          }

          const spParam =
            filter === 'playlist'
              ? '&sp=EgIQAw%253D%253D'
              : filter === 'video'
              ? '&sp=EgIQAQ%253D%253D'
              : filter === 'channel'
              ? '&sp=EgIQAg%253D%253D'
              : ''
          const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}${spParam}`

          const response = await fetch(ytUrl, { headers: YT_HEADERS })
          if (!response.ok) throw new Error(`YouTube returned HTTP ${response.status}`)

          const html = await response.text()
          const data = extractYtInitialData(html)
          if (!data) throw new Error('Could not parse YouTube search results.')
          const items: SearchItem[] = []
          collectRenderers(data, items, new Set())
          const continuationToken = findContinuationToken(data)

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ items, continuationToken }))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'YouTube search failed',
              items: [],
            })
          )
        }
      })

      // 2. Live YouTube Autocomplete Suggestions
      server.middlewares.use('/api/youtube/suggest', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost')
          const q = (url.searchParams.get('q') || '').trim()
          if (!q) {
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ suggestions: [] }))
            return
          }
          const resp = await fetch(
            `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(q)}`,
            { headers: YT_HEADERS }
          )
          const json = await resp.json()
          const suggestions = Array.isArray(json?.[1]) ? json[1].slice(0, 8) : []
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ suggestions }))
        } catch {
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ suggestions: [] }))
        }
      })

      // 3. Full Playlist Lecture Extractor (zero API key needed)
      server.middlewares.use('/api/youtube/playlist', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost')
          const listId = (url.searchParams.get('list') || '').trim()
          if (!listId) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Missing playlist list ID', lectures: [] }))
            return
          }
          const resp = await fetch(`https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`, {
            headers: YT_HEADERS,
          })
          if (!resp.ok) throw new Error(`YouTube playlist HTTP ${resp.status}`)
          const html = await resp.text()
          const data = extractYtInitialData(html)
          const videos: { videoId: string; title: string; duration?: string }[] = []
          const seen = new Set<string>()
          if (data) collectPlaylistVideos(data, videos, seen)

          if (videos.length === 0) {
            const nextRes = await fetch('https://www.youtube.com/youtubei/v1/next?prettyPrint=false', {
              method: 'POST',
              headers: { ...YT_HEADERS, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                context: { client: { clientName: 'WEB', clientVersion: '2.20240501.00.00' } },
                playlistId: listId,
              }),
            })
            if (nextRes.ok) {
              const nextData = await nextRes.json()
              collectPlaylistVideos(nextData, videos, seen)
            }
          }

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ lectures: videos }))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Failed to load playlist lectures',
              lectures: [],
            })
          )
        }
      })
    },
  }
}

function adminApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'studyhub-admin-api',
    configureServer(server) {
      for (const key of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'STUDYHUB_OWNER_EMAIL', 'STUDYHUB_OWNER_UID', 'VITE_FIREBASE_PROJECT_ID']) {
        if (env[key] && !process.env[key]) {
          process.env[key] = env[key]
        }
      }
      server.middlewares.use('/api/admin', async (req, res) => {
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(Buffer.from(chunk))
          const bodyText = Buffer.concat(chunks).toString('utf8')
          const { handler } = await import('./netlify/functions/admin.mjs')
          const result = await handler({
            httpMethod: req.method || 'GET',
            path: `/api/admin${(req.url || '/').split('?')[0]}`,
            headers: req.headers as Record<string, string>,
            body: bodyText,
          })
          res.statusCode = result.statusCode
          for (const [k, v] of Object.entries(result.headers || {})) {
            res.setHeader(k, String(v))
          }
          res.end(result.body)
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Admin middleware error' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), youtubePlugin(), adminApiPlugin(env)],
  }
})
