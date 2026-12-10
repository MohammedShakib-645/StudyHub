# STUDYHUB 2.0 — PHASE 1 COMPLETE PROJECT AUDIT

**Audit Date:** 2026-12-10  
**Workspace:** `d:\SEM 2 RESOURCES WEB`  
**Live Dev Target:** `http://localhost:5174/`  

---

## 1. Existing Functionality

StudyHub 1.0 is a local-first B.Tech personal learning web application built with React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Lucide icons, and IndexedDB (`idb`).

### Implemented Pages & Components
- **TopHeader** (`src/components/layout/TopHeader.tsx`): Sticky `56px` YouTube-style header with sidebar toggle, StudyHub brand mark, live YouTube autocomplete search bar (`/api/youtube/suggest`), Command Palette (`⌘K`) trigger, Quick Add (`+`) trigger, and Dark/Light theme toggle.
- **Sidebar & MobileNav** (`src/components/layout/Sidebar.tsx`, `src/components/layout/MobileNav.tsx`): Collapsible desktop sidebar (`228px` / `72px`), followed teachers strip, watch history list, mobile slide-over drawer, and 5-tab mobile bottom navigation bar.
- **OverviewPage** (`src/pages/OverviewPage.tsx`): YouTube-style Home Feed with horizontal category chips, 4-column video/playlist grid, pagination (`Load More Videos`), and fallback to preloaded playlists when offline/static.
- **LearningStudioPage & YouTubePlayer** (`src/pages/LearningStudioPage.tsx`, `src/components/studio/YouTubePlayer.tsx`): Official YouTube IFrame Player API integration, 2-column YouTube Watch layout, full-screen Theatre Mode (`requestFullscreen()`), subject/unit syllabus drawer, automatic playlist lecture extraction (`/api/youtube/playlist`), quick lecture notes, bookmarking, manual lecture URL adder, and Up Next related feed.
- **YouTubeLibraryPage** (`src/pages/YouTubeLibraryPage.tsx`): Live YouTube search (`all`, `video`, `playlist`, `channel`) with `Load More Results` pagination + Saved Library with subject/language filters and edit/delete.
- **SubjectsPage** (`src/pages/SubjectsPage.tsx`): 4 preloaded subjects (`S25AM405PC` ML, `S25AM404PC` CN, `S25AM403PC` ADA, `S25AM402PC` OS), 5 units each, interactive topic status (`not_started` / `in_progress` / `completed`), inline add/edit/delete topics, and custom subject creation.
- **ChannelsPage** (`src/pages/ChannelsPage.tsx`): Multi-category live YouTube channel discovery, follow/unfollow, saved channels directory, and auto-creation when saving videos/playlists.
- **BooksPage** (`src/pages/BooksPage.tsx`): Textbook & reference library (Kurose & Ross, Tanenbaum, Forouzan, CLRS, Silberschatz, Tom Mitchell) with subject filter and add/delete.
- **NotesPage** (`src/pages/NotesPage.tsx`): Searchable, tagged, subject/unit-linked study notes with create/edit/delete.
- **BookmarksPage** (`src/pages/BookmarksPage.tsx`): Saved lecture bookmarks with direct launch in Watch Studio.
- **PlannerPage** (`src/pages/PlannerPage.tsx`): Custom daily/weekly study tasks with date filter and completion toggles.
- **AnalyticsPage** (`src/pages/AnalyticsPage.tsx`): Real calculated overall, subject, and unit completion percentages, learning streak, and watch history.
- **SettingsPage** (`src/pages/SettingsPage.tsx`): Student profile, semester, theme toggle, optional YouTube Data API v3 key, JSON export/import (merge with duplicate detection or replace), and workspace reset.
- **CommandPalette** (`src/components/search/CommandPalette.tsx`): `Ctrl+K` / `⌘K` global search across subjects, units, topics, playlists, lectures, channels, books, and notes.

---

## 2. Existing Architecture

- **Frontend State:** Single React Context (`src/context/StudyHubContext.tsx`) holding `StudyHubDatabase` in memory and persisting updates asynchronously to IndexedDB.
- **Build & Dev Tooling:** `vite.config.ts` bundles React + Tailwind v4 and injects a custom Vite dev-server plugin (`studyhub-youtube-connector`) exposing `/api/youtube/search`, `/api/youtube/suggest`, and `/api/youtube/playlist`.
- **Production Serverless:** `netlify.toml` redirects `/api/youtube/*` to `/.netlify/functions/youtube` (`netlify/functions/youtube.mjs`) and falls back `/*` to `/index.html` for SPA routing.

---

## 3. Existing Database Structure

- **IndexedDB Database:** `studyhub_db` (`DB_VERSION = 1`), single object store `workspace`, single root record key `primary_state`.
- **localStorage:** `studyhub_prefs_v1` storing `{ theme, sidebarCollapsed }`.
- **Root Schema (`StudyHubDatabase`):**
  - `version: number`
  - `subjects: Subject[]`
  - `channels: Channel[]`
  - `resources: YouTubeResource[]`
  - `books: Book[]`
  - `notes: StudyNote[]`
  - `bookmarks: Bookmark[]`
  - `plannerTasks: StudyPlanTask[]`
  - `watchHistory: WatchHistoryEntry[]`
  - `activityDays: StudyActivityDay[]`
  - `settings: AppSettings`

---

## 4. Existing API Functionality

- `/api/youtube/search`: Scrapes public YouTube search HTML (`ytInitialData`) or calls `youtubei/v1/search` with `continuationToken` for pagination; supports `all`, `video`, `playlist`, `channel` filters.
- `/api/youtube/suggest`: Proxies `suggestqueries.google.com/complete/search?client=firefox&ds=yt`.
- `/api/youtube/playlist`: Extracts `playlistVideoRenderer` / `playlistPanelVideoRenderer` from YouTube playlist HTML or `youtubei/v1/next`.
- `src/services/youtubeApi.ts` & `src/services/youtubeSearch.ts`: Optional user-supplied YouTube Data API v3 key fallback for `playlistItems` and `search`.

---

## 5. Missing Features (StudyHub 2.0 Target Gaps)

1. **Module A (Home Feed):** Personalized recommendations from watch history, Watch Later queue, Hide/Dismiss recommendations, Recently Viewed Subjects row, custom feed categories.
2. **Module B (Advanced Video Player):** Playback speed selector (`0.5x–2x`), Picture-in-Picture / Floating Mini Player, keyboard shortcuts (`Space/K`, `J/L`, `M`, `F`, `T`), auto-next lecture toggle, resume playback timestamp, quality/captions hooks, video looping & A-B section looping, Media Session API, player themes.
3. **Module C (Download Manager):** Dedicated Downloads page, download queue (pause/resume/cancel/retry), download progress & history, categories, offline PDF/Notes/Study-material downloads, bulk downloads, cache cleanup.
4. **Module D (Storage Management):** Storage Dashboard (`navigator.storage.estimate()`), subject-wise & file-wise storage breakdown, OPFS + IndexedDB binary file storage (avoiding base64 bloat), duplicate & large file detection, custom storage limits, Recycle Bin (soft delete, restore, permanent delete), custom folders, drag-and-drop uploads.
5. **Module E (Advanced Search):** Duration filter, upload-date filter, relevance/view-count sorting, search history + clear history, saved searches.
6. **Module F (Channel Management):** Channel profile modal/view with playlists, latest uploads, channel categories, favorite toggle, activity history.
7. **Module G (AI Study Assistant):** Dedicated AI Study pages (AI Assistant chatbot, PDF Chat, Quiz/MCQ Generator, Flashcards with spaced-repetition flip, Summarizer, Mind Map / Code Explainer / Revision & Timetable Generator) with configurable real AI providers (Gemini / OpenAI-compatible / Local Ollama) and graceful offline fallback when no provider key is configured.
8. **Module H (Notes & Documents):** Rich-text/Markdown live preview, color-coded notes, autosave indicator, version history, `.txt` & print-to-PDF export, image/PDF attachments, timestamped lecture notes, canvas/handwritten sketch pad.
9. **Module I (Productivity):** Pomodoro & custom focus timer, study calendar, exam countdowns, assignment deadlines, study/revision reminders, daily activity heatmap, achievement badges, study session history.
10. **Module J (Analytics):** Total/daily/weekly/monthly watch time tracking, activity trends chart, exportable progress reports.
11. **Module K (PWA, Offline, Sync & Themes):** Web App Manifest + Service Worker for PWA install & offline dashboard, custom accent themes, global notifications center, multi-select bulk actions, custom learning paths, subject prerequisites, reusable study templates, cloud sync adapter (Supabase/JSON endpoint ready).

---

## 6. Potential Bugs Identified

1. **Single-blob IndexedDB write amplification:** Writing the entire `StudyHubDatabase` JSON to `primary_state` on every keystroke or watch tick will degrade performance once notes, files, or AI conversations grow.
2. **No `localStorage` vs `IndexedDB` migration guard:** Upgrading `DB_VERSION` must preserve `primary_state` verbatim and migrate incrementally without touching existing subjects, notes, or bookmarks.
3. **Chunk size warning:** `dist/assets/index-*.js` is ~504 kB; route/page-level `React.lazy` code splitting is needed for fast initial load.
4. **YouTube IFrame player state polling:** Playback position (`getCurrentTime()`) is not yet periodically saved for resume playback.
5. **No React Error Boundary:** An unhandled render error in one page could crash the whole app shell.

---

## 7. Performance Issues

- All 11 pages are eagerly imported in `src/App.tsx`.
- No in-memory/IndexedDB response cache for `/api/youtube/search` (repeated chip switches re-fetch from YouTube).
- No Web Worker or chunked handling for large PDFs/binary files yet.

---

## 8. Security Issues

- `youtubeApiKey` is stored in browser IndexedDB (`settings.youtubeApiKey`). Any new AI provider keys must NEVER be hardcoded in frontend bundles; users must supply them at runtime or via server-side environment variables, with clear warnings and local-only storage.
- User-uploaded HTML/Markdown/SVG notes must be rendered safely without `dangerouslySetInnerHTML` XSS vectors.
- External URLs must validate `http:` / `https:` protocols before rendering links.

---

## 9. Implementation Roadmap (Sequential Phases 2–15)

- **Phase 2:** `STUDYHUB_ARCHITECTURE.md` & `STUDYHUB_PROGRESS.md` baseline.
- **Phase 3:** Versioned IndexedDB `v2` migration (`studyhub_db`) with new dedicated object stores (`files`, `folders`, `downloads`, `watchLater`, `searchHistory`, `notifications`, `studySessions`, `flashcards`, `quizzes`, `achievements`, `revisions`, `examSchedule`, `aiConversations`, `aiMessages`, `fileVersions`, `recycleBin`, `learningPaths`), OPFS file storage service, and automatic pre-migration backup snapshot.
- **Phase 4:** Categorized collapsible Sidebar (`HOME`, `LEARNING`, `LIBRARY`, `AI STUDY`, `PRODUCTIVITY`, `TRACKING`, `PERSONAL`, `SYSTEM`), Error Boundary, Notification Center, Custom Themes, and `React.lazy` code splitting.
- **Phase 5:** Advanced Home Feed (Continue Watching, Watch Later, Trending, Recommended Playlists, Hide/Dismiss, Recently Viewed Subjects).
- **Phase 6:** Advanced YouTube Player (Speed, PiP, Floating Mini Player, Keyboard Shortcuts, Auto-Next, Resume Position, Chapters, A-B Loop, Media Session API).
- **Phase 7–8:** Download Manager, Storage Management (OPFS + Storage API quota + Recycle Bin + Folders), and Offline PDF/Document Reader.
- **Phase 9:** AI Study Assistant (AI Chat, PDF Chat, Quiz/MCQ Generator, Flashcards, Summarizer, Mind Map, Timetable) with real Gemini / OpenAI / Ollama support and zero fake AI responses.
- **Phase 10:** Enhanced Notes (Markdown preview, color coding, autosave, version history, TXT/PDF export, timestamped notes, sketch pad) & Multi-select bulk actions.
- **Phase 11–12:** Productivity (Pomodoro, Exam Countdowns, Heatmap, Revisions, Calendar) & Analytics + Achievements.
- **Phase 13–14:** PWA (`manifest.webmanifest` + Service Worker + offline indicator) & Cloud Sync / Backup center.
- **Phase 15:** Full verification (`tsc -b`, `npm run build`, browser E2E checks) and final documentation suite (`STUDYHUB_DATABASE.md`, `STUDYHUB_API_DOCUMENTATION.md`, `STUDYHUB_TEST_REPORT.md`, `STUDYHUB_SETUP_GUIDE.md`).
