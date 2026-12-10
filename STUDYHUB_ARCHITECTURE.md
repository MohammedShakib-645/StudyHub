# STUDYHUB 2.0 — ARCHITECTURE & IMPLEMENTATION PLAN

## 1. Architectural Principles
- **Non-destructive evolution:** Existing `studyhub_db` (`workspace.primary_state`) is preserved untouched during upgrade from `DB_VERSION = 1` to `DB_VERSION = 2`. An automatic pre-migration snapshot is written to `localStorage` (`studyhub_pre_v2_backup`) before any schema upgrade runs.
- **Zero-API-key core + Bring-Your-Own-Key (BYOK) AI & YouTube Data:** YouTube playback, search, autocomplete, channel discovery, and playlist loading work locally and on Netlify without paid API keys. AI features connect to real configurable providers (Google Gemini API, OpenAI-compatible endpoints, or local Ollama) with honest fallback messaging when unconfigured.
- **OPFS + IndexedDB Hybrid Storage:** Structured metadata resides in IndexedDB stores with proper indexes; binary files (PDFs, images, offline study materials) use Origin Private File System (`navigator.storage.getDirectory()`) when available, with Blob fallback in IndexedDB—avoiding base64 bloat.
- **Lazy-loaded Route Architecture:** All 20+ pages are code-split via `React.lazy` + `Suspense` wrapped in a React `ErrorBoundary`.

## 2. Target Navigation Architecture (`NavSection`)
- **HOME:** `overview` (Dashboard), `explore` (Explore), `trending` (Trending)
- **LEARNING:** `studio` (Watch Studio), `subjects` (Subjects), `courses` (Courses & Learning Paths), `channels` (Channels), `library` (YouTube Search & Playlists)
- **LIBRARY:** `watch_later` (Watch Later), `history` (History), `downloads` (Downloads), `books` (Books), `documents` (Documents & PDF Reader)
- **AI STUDY:** `ai_assistant` (AI Assistant & Doubt Solver), `pdf_chat` (PDF Chat), `quiz_gen` (Quiz Generator), `flashcards` (Flashcards), `summarizer` (Summarizer & Mind Map)
- **PRODUCTIVITY:** `planner` (Planner & Deadlines), `calendar` (Study Calendar), `pomodoro` (Pomodoro & Focus), `revision` (Revision & Exams)
- **TRACKING:** `analytics` (Analytics & Watch Time), `achievements` (Achievements & Heatmap), `study_history` (Study Session History)
- **PERSONAL:** `notes` (Rich Notes & Sketch), `bookmarks` (Bookmarks), `storage` (Storage Dashboard), `recycle_bin` (Recycle Bin)
- **SYSTEM:** `settings` (Settings & Themes), `backup` (Backup & Cloud Sync)

## 3. IndexedDB v2 Object Stores (`studyhub_db`)
Preserved v1 store:
- `workspace` (existing `primary_state` preserved)

New v2 indexed stores:
- `files` (keyPath: `id`, indexes: `subjectId`, `folderId`, `deletedAt`)
- `folders` (keyPath: `id`, indexes: `subjectId`)
- `downloads` (keyPath: `id`, indexes: `status`, `category`, `subjectId`)
- `watchProgress` (keyPath: `key`, indexes: `resourceId`, `updatedAt`)
- `watchLater` (keyPath: `id`, indexes: `addedAt`)
- `searchHistory` (keyPath: `id`, indexes: `createdAt`)
- `notifications` (keyPath: `id`, indexes: `read`, `createdAt`)
- `studySessions` (keyPath: `id`, indexes: `subjectId`, `startedAt`)
- `flashcards` (keyPath: `id`, indexes: `subjectId`, `nextReviewAt`)
- `quizzes` (keyPath: `id`, indexes: `subjectId`, `createdAt`)
- `achievements` (keyPath: `id`)
- `revisions` (keyPath: `id`, indexes: `dueDate`, `subjectId`)
- `examSchedule` (keyPath: `id`, indexes: `examDate`)
- `aiConversations` (keyPath: `id`, indexes: `updatedAt`)
- `aiMessages` (keyPath: `id`, indexes: `conversationId`, `createdAt`)
- `fileVersions` (keyPath: `id`, indexes: `noteId`, `createdAt`)
- `recycleBin` (keyPath: `id`, indexes: `itemType`, `deletedAt`)
- `learningPaths` (keyPath: `id`, indexes: `subjectId`)
