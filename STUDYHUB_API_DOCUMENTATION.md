# STUDYHUB 2.0 — API & INTEGRATION DOCUMENTATION

## 1. Local & Netlify Serverless YouTube Endpoints
Handled by Vite dev middleware (`vite.config.ts`) in development and Netlify Function (`netlify/functions/youtube.mjs` via `netlify.toml` redirect `/api/youtube/* -> /.netlify/functions/youtube`) in production.

### `GET /api/youtube/search`
- **Query Params:**
  - `q`: Search query string
  - `filter`: `all` | `video` | `playlist` | `channel`
  - `continuation`: Optional YouTube `continuationToken` for pagination
- **Response:** `{ items: YouTubeSearchResult[], continuationToken: string | null }`

### `GET /api/youtube/suggest`
- **Query Params:** `q` (partial search query)
- **Response:** `{ suggestions: string[] }`

### `GET /api/youtube/playlist`
- **Query Params:** `list` (YouTube playlist ID)
- **Response:** `{ lectures: { videoId: string, title: string, duration?: string }[] }`

## 2. Optional Bring-Your-Own-Key (BYOK) External APIs
Configured by the user in **Settings** and stored strictly in browser IndexedDB:
- **YouTube Data API v3 (`youtubeApiKey`):** Optional fallback for search (`googleapis.com/youtube/v3/search`) and playlist items (`googleapis.com/youtube/v3/playlistItems`).
- **AI Study Providers (`src/services/aiService.ts`):**
  - **Google Gemini:** `generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
  - **OpenAI:** `api.openai.com/v1/chat/completions`
  - **Local Ollama:** `http://localhost:11434/api/chat` (or custom URL)
- **YouTube IFrame Player API:** Official `https://www.youtube.com/iframe_api` for embedded playback, playback speed, looping, and Media Session metadata.
