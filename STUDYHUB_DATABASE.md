# STUDYHUB 2.0 — DATABASE ARCHITECTURE & MIGRATIONS

## 1. Databases
- **`studyhub_db` (IndexedDB `DB_VERSION = 2`):** Primary structured metadata store.
- **`studyhub_blobs_v1` (IndexedDB `DB_VERSION = 1`):** Fallback binary Blob store when Origin Private File System (OPFS) is unavailable.
- **OPFS (`navigator.storage.getDirectory()`):** Primary binary storage under `studyhub_files/<fileId>` for PDFs, images, and offline materials.
- **`localStorage`:**
  - `studyhub_prefs_v1`: Fast theme/sidebar/accent preferences.
  - `studyhub_pre_v2_backup`: Automatic pre-migration snapshot created when upgrading from `DB_VERSION = 1` to `DB_VERSION = 2`.

## 2. Object Stores (`studyhub_db` v2)
| Store | KeyPath | Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `workspace` | out-of-line (`primary_state`) | — | Core subjects, units, topics, channels, resources, books, notes, bookmarks, planner, watchHistory, activityDays, settings |
| `files` | `id` | `subjectId`, `folderId`, `createdAt` | Metadata for uploaded & downloaded offline files |
| `folders` | `id` | `subjectId` | Custom folder organization |
| `downloads` | `id` | `status`, `category`, `subjectId` | Download manager queue, progress, and history |
| `watchProgress` | `key` | `resourceId`, `updatedAt` | Resume playback timestamps |
| `watchLater` | `id` | `addedAt` | Queued lectures to watch later |
| `searchHistory` | `id` | `createdAt` | Recent and pinned/saved searches |
| `notifications` | `id` | `createdAt` | Global notification center entries |
| `studySessions` | `id` | `subjectId`, `startedAt` | Logged Pomodoro & focus timer sessions |
| `flashcards` | `id` | `subjectId`, `nextReviewAt` | Spaced-repetition flashcards |
| `quizzes` | `id` | `subjectId`, `createdAt` | Saved AI-generated MCQ quizzes & scores |
| `achievements` | `id` | — | Unlocked badge records |
| `revisions` | `id` | `dueDate`, `subjectId` | Spaced revision reminders |
| `examSchedule` | `id` | `examDate` | Exam & assignment countdowns |
| `aiConversations` | `id` | `updatedAt` | AI conversation metadata |
| `aiMessages` | `id` | `conversationId`, `createdAt` | AI chat messages |
| `fileVersions` | `id` | `noteId`, `createdAt` | Automatic note edit version snapshots |
| `recycleBin` | `id` | `itemType`, `deletedAt` | Soft-deleted notes, resources, books, bookmarks, channels, files |
| `learningPaths` | `id` | `subjectId` | Custom milestone-based learning paths |

## 3. Data Protection & Rollback
- All v1 records in `workspace.primary_state` are preserved untouched during v2 upgrade.
- Soft-deleted items move to `recycleBin` and can be restored anytime via **Recycle Bin**.
- Full JSON export (`Export JSON Backup`) and merge-with-duplicate-detection import (`Import JSON Backup`) are available in **Settings / Backup & Sync**.
