# STUDYHUB 2.0 — SETUP & DEPLOYMENT GUIDE

## 1. Local Development
```bash
npm install
npm run dev -- --port 5174
```
Open **http://localhost:5174/** in your browser.

## 2. Production Build
```bash
npm run build
```
Outputs the production bundle and PWA assets (`manifest.webmanifest`, `sw.js`) to `dist/`.

## 3. Deploying to Netlify
- **Recommended (Full Serverless YouTube Support):** Connect your GitHub repository to Netlify. `netlify.toml` automatically builds `dist/` and deploys `netlify/functions/youtube.mjs` for `/api/youtube/*`.
- **Static Drop:** Drag & drop `dist/` to `https://app.netlify.com/drop` (note: static-only deploy requires a free YouTube Data API v3 key in **Settings** for live YouTube search, while preloaded playlists embed without any key).

## 4. Optional AI & API Keys
- Open **Settings** inside StudyHub to configure:
  - **AI Provider:** Google Gemini, OpenAI, or Local Ollama (`http://localhost:11434`).
  - **YouTube Data API v3 Key:** Optional for static deployments.
  - **Cloud Sync Endpoint:** Optional custom JSON sync webhook.
