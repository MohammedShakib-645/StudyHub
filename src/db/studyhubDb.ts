import { openDB, type IDBPDatabase } from 'idb';
import { createInitialSeedData } from '../data/seedData';
import type { StudyHubDatabase } from '../types/studyhub';

const DB_NAME = 'studyhub_db';
export const DB_VERSION = 3;
const STORE_NAME = 'workspace';
const ROOT_KEY = 'primary_state';
const PREF_STORAGE_KEY = 'studyhub_prefs_v1';
const PRE_MIGRATION_BACKUP_KEY = 'studyhub_pre_v2_backup';

export const V2_STORES = [
  'files',
  'folders',
  'downloads',
  'watchProgress',
  'watchLater',
  'searchHistory',
  'notifications',
  'studySessions',
  'flashcards',
  'quizzes',
  'achievements',
  'revisions',
  'examSchedule',
  'aiConversations',
  'aiMessages',
  'fileVersions',
  'recycleBin',
  'learningPaths',
  'smartBoards',
] as const;

export type V2StoreName = (typeof V2_STORES)[number];

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }

        // Non-destructive pre-migration snapshot if upgrading from v1
        if (oldVersion > 0 && oldVersion < 2 && db.objectStoreNames.contains(STORE_NAME)) {
          try {
            const ws = transaction.objectStore(STORE_NAME);
            ws.get(ROOT_KEY).then((existing) => {
              if (existing) {
                localStorage.setItem(PRE_MIGRATION_BACKUP_KEY, JSON.stringify(existing));
              }
            }).catch(() => {});
          } catch {
            // ignore snapshot error
          }
        }

        const ensureStore = (name: V2StoreName, keyPath: string, indexes: string[] = []) => {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath });
            for (const idx of indexes) {
              store.createIndex(idx, idx, { unique: false });
            }
          }
        };

        ensureStore('files', 'id', ['subjectId', 'folderId', 'createdAt']);
        ensureStore('folders', 'id', ['subjectId']);
        ensureStore('downloads', 'id', ['status', 'category', 'subjectId']);
        ensureStore('watchProgress', 'key', ['resourceId', 'updatedAt']);
        ensureStore('watchLater', 'id', ['addedAt']);
        ensureStore('searchHistory', 'id', ['createdAt']);
        ensureStore('notifications', 'id', ['createdAt']);
        ensureStore('studySessions', 'id', ['subjectId', 'startedAt']);
        ensureStore('flashcards', 'id', ['subjectId', 'nextReviewAt']);
        ensureStore('quizzes', 'id', ['subjectId', 'createdAt']);
        ensureStore('achievements', 'id');
        ensureStore('revisions', 'id', ['dueDate', 'subjectId']);
        ensureStore('examSchedule', 'id', ['examDate']);
        ensureStore('aiConversations', 'id', ['updatedAt']);
        ensureStore('aiMessages', 'id', ['conversationId', 'createdAt']);
        ensureStore('fileVersions', 'id', ['noteId', 'createdAt']);
        ensureStore('recycleBin', 'id', ['itemType', 'deletedAt']);
        ensureStore('learningPaths', 'id', ['subjectId']);
        ensureStore('smartBoards', 'id', ['subjectId', 'updatedAt']);
      },
    });
  }
  return dbPromise;
}

export async function getAllFromStore<T>(storeName: V2StoreName): Promise<T[]> {
  try {
    const db = await getDb();
    return (await db.getAll(storeName)) as T[];
  } catch {
    return [];
  }
}

export async function putInStore<T>(storeName: V2StoreName, item: T): Promise<void> {
  const db = await getDb();
  await db.put(storeName, item);
}

export async function deleteFromStore(storeName: V2StoreName, key: string): Promise<void> {
  const db = await getDb();
  await db.delete(storeName, key);
}

export async function clearStore(storeName: V2StoreName): Promise<void> {
  const db = await getDb();
  await db.clear(storeName);
}

export async function loadDatabase(): Promise<StudyHubDatabase> {
  const seed = createInitialSeedData();
  try {
    const db = await getDb();
    const stored = (await db.get(STORE_NAME, ROOT_KEY)) as StudyHubDatabase | undefined;
    if (stored && Array.isArray(stored.subjects) && stored.subjects.length > 0) {
      return {
        ...seed,
        ...stored,
        settings: {
          ...seed.settings,
          ...(stored.settings || {}),
        },
      };
    }
    await db.put(STORE_NAME, seed, ROOT_KEY);
    return seed;
  } catch {
    return seed;
  }
}

export async function saveDatabase(state: StudyHubDatabase): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_NAME, state, ROOT_KEY);
    localStorage.setItem(
      PREF_STORAGE_KEY,
      JSON.stringify({
        theme: state.settings.theme,
        sidebarCollapsed: state.settings.sidebarCollapsed,
        accentTheme: state.settings.accentTheme,
      })
    );
  } catch (err) {
    console.error('Failed to persist StudyHub database:', err);
  }
}

export function loadQuickPrefs(): { theme?: 'dark' | 'light'; sidebarCollapsed?: boolean } {
  try {
    const raw = localStorage.getItem(PREF_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function validateBackupPayload(raw: unknown): { valid: boolean; data?: StudyHubDatabase; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Partial<StudyHubDatabase>;
  if (!Array.isArray(obj.subjects) || !Array.isArray(obj.resources)) {
    return { valid: false, error: 'Backup file is missing required StudyHub collections (subjects, resources).' };
  }
  const seed = createInitialSeedData();
  const normalized: StudyHubDatabase = {
    version: typeof obj.version === 'number' ? obj.version : 2,
    subjects: obj.subjects,
    channels: Array.isArray(obj.channels) ? obj.channels : [],
    resources: obj.resources,
    books: Array.isArray(obj.books) ? obj.books : [],
    notes: Array.isArray(obj.notes) ? obj.notes : [],
    bookmarks: Array.isArray(obj.bookmarks) ? obj.bookmarks : [],
    plannerTasks: Array.isArray(obj.plannerTasks) ? obj.plannerTasks : [],
    watchHistory: Array.isArray(obj.watchHistory) ? obj.watchHistory : [],
    activityDays: Array.isArray(obj.activityDays) ? obj.activityDays : [],
    hiddenFeedIds: Array.isArray(obj.hiddenFeedIds) ? obj.hiddenFeedIds : [],
    recentSubjectIds: Array.isArray(obj.recentSubjectIds) ? obj.recentSubjectIds : [],
    customFeedCategories: Array.isArray(obj.customFeedCategories) ? obj.customFeedCategories : [],
    settings: {
      ...seed.settings,
      ...(obj.settings || {}),
    },
  };
  return { valid: true, data: normalized };
}

export function mergeWithDuplicateDetection(
  current: StudyHubDatabase,
  incoming: StudyHubDatabase
): { merged: StudyHubDatabase; addedCount: number; skippedDuplicates: number } {
  let addedCount = 0;
  let skippedDuplicates = 0;

  const mergeById = <T extends { id: string }>(existing: T[], next: T[], dedupKey?: (item: T) => string): T[] => {
    const map = new Map<string, T>();
    const keys = new Set<string>();
    for (const item of existing) {
      map.set(item.id, item);
      if (dedupKey) keys.add(dedupKey(item));
    }
    for (const item of next) {
      const key = dedupKey ? dedupKey(item) : item.id;
      if (map.has(item.id) || keys.has(key)) {
        skippedDuplicates += 1;
      } else {
        map.set(item.id, item);
        keys.add(key);
        addedCount += 1;
      }
    }
    return Array.from(map.values());
  };

  const activityMap = new Map(current.activityDays.map((d) => [d.date, d]));
  for (const day of incoming.activityDays) {
    if (activityMap.has(day.date)) {
      skippedDuplicates += 1;
    } else {
      activityMap.set(day.date, day);
      addedCount += 1;
    }
  }

  const merged: StudyHubDatabase = {
    ...current,
    subjects: mergeById(current.subjects, incoming.subjects, (s) => s.code.toLowerCase()),
    channels: mergeById(current.channels, incoming.channels, (c) => c.name.toLowerCase()),
    resources: mergeById(current.resources, incoming.resources, (r) => r.playlistId || r.videoId || r.url),
    books: mergeById(current.books, incoming.books, (b) => `${b.title.toLowerCase()}|${b.subjectId}`),
    notes: mergeById(current.notes, incoming.notes),
    bookmarks: mergeById(current.bookmarks, incoming.bookmarks, (b) => b.url),
    plannerTasks: mergeById(current.plannerTasks, incoming.plannerTasks),
    watchHistory: mergeById(current.watchHistory, incoming.watchHistory),
    activityDays: Array.from(activityMap.values()),
  };

  return { merged, addedCount, skippedDuplicates };
}
