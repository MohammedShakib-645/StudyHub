import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialSeedData } from '../data/seedData';
import {
  clearStore,
  deleteFromStore,
  getAllFromStore,
  loadDatabase,
  mergeWithDuplicateDetection,
  putInStore,
  saveDatabase,
  validateBackupPayload,
} from '../db/studyhubDb';
import { deleteBinaryFile, saveBinaryFile } from '../db/opfsStorage';
import type {
  AppNotification,
  AppSettings,
  Bookmark,
  Book,
  Channel,
  DownloadItem,
  ExamItem,
  FlashcardItem,
  FolderItem,
  LearningPathItem,
  LectureItem,
  NavSection,
  NoteVersion,
  ProgressStatus,
  QuizItem,
  RecycleBinItem,
  RevisionItem,
  SearchHistoryItem,
  StoredFile,
  StudyHubDatabase,
  StudyNote,
  StudyPlanTask,
  StudySession,
  Subject,
  WatchHistoryEntry,
  WatchLaterItem,
  YouTubeResource,
} from '../types/studyhub';
import { createId, todayIsoDate } from '../utils/id';

export interface StudioLaunchTarget {
  resourceId?: string;
  subjectId?: string;
  unitId?: string;
  lectureIndex?: number;
  videoId?: string;
  playlistId?: string;
  title?: string;
  channelName?: string;
  url?: string;
}

interface StudyHubContextValue {
  db: StudyHubDatabase;
  loading: boolean;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedSubjectId: string | null;
  setSelectedSubjectId: (id: string | null) => void;
  studioTarget: StudioLaunchTarget | null;
  openInStudio: (target: StudioLaunchTarget) => void;
  miniPlayerActive: boolean;
  setMiniPlayerActive: (active: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  youtubeSearchQuery: string;
  setYoutubeSearchQuery: (q: string) => void;

  // V2 Stores
  watchLater: WatchLaterItem[];
  searchHistory: SearchHistoryItem[];
  notifications: AppNotification[];
  files: StoredFile[];
  folders: FolderItem[];
  downloads: DownloadItem[];
  studySessions: StudySession[];
  flashcards: FlashcardItem[];
  quizzes: QuizItem[];
  revisions: RevisionItem[];
  examSchedule: ExamItem[];
  recycleBin: RecycleBinItem[];
  learningPaths: LearningPathItem[];
  noteVersions: NoteVersion[];

  // Settings
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleTheme: () => void;

  // Subjects & Syllabus
  addSubject: (input: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  markSubjectViewed: (id: string) => void;
  addTopic: (subjectId: string, unitId: string, title: string) => void;
  updateTopic: (subjectId: string, unitId: string, topicId: string, patch: { title?: string; status?: ProgressStatus; notes?: string }) => void;
  deleteTopic: (subjectId: string, unitId: string, topicId: string) => void;
  updateUnit: (subjectId: string, unitId: string, patch: { title?: string; description?: string }) => void;

  // Feed preferences
  hideFeedItem: (id: string) => void;
  addCustomFeedCategory: (label: string) => void;

  // YouTube Resources & Lectures
  addResource: (input: Omit<YouTubeResource, 'id' | 'createdAt'>) => string;
  updateResource: (id: string, patch: Partial<YouTubeResource>) => void;
  deleteResource: (id: string) => void;
  addLectureToResource: (resourceId: string, lecture: Omit<LectureItem, 'id'>) => void;
  toggleLectureCompleted: (resourceId: string, lectureId: string, completed?: boolean) => void;
  setResourceLectures: (resourceId: string, lectures: LectureItem[]) => void;

  // Watch Later & Search History
  toggleWatchLater: (item: Omit<WatchLaterItem, 'addedAt'>) => void;
  addSearchHistory: (query: string, filter: string) => void;
  toggleSavedSearch: (id: string) => void;
  clearSearchHistory: () => void;

  // Channels
  addChannel: (input: Omit<Channel, 'id' | 'createdAt'>) => string;
  updateChannel: (id: string, patch: Partial<Channel>) => void;
  deleteChannel: (id: string) => void;

  // Books
  addBook: (input: Omit<Book, 'id' | 'createdAt'>) => string;
  updateBook: (id: string, patch: Partial<Book>) => void;
  deleteBook: (id: string) => void;

  // Notes & Versions
  addNote: (input: Omit<StudyNote, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateNote: (id: string, patch: Partial<StudyNote>) => void;
  deleteNote: (id: string) => void;

  // Bookmarks
  addBookmark: (input: Omit<Bookmark, 'id' | 'createdAt'>) => string;
  deleteBookmark: (id: string) => void;

  // Planner
  addPlannerTask: (input: Omit<StudyPlanTask, 'id' | 'createdAt'>) => string;
  togglePlannerTask: (id: string) => void;
  deletePlannerTask: (id: string) => void;

  // Files, Folders & Downloads
  uploadLocalFile: (file: File, subjectId?: string, folderId?: string) => Promise<StoredFile>;
  deleteStoredFile: (fileId: string) => Promise<void>;
  createFolder: (name: string, subjectId?: string) => Promise<FolderItem>;
  deleteFolder: (folderId: string) => Promise<void>;
  startDownload: (input: { title: string; url: string; category: DownloadItem['category']; subjectId?: string; unitId?: string }) => Promise<void>;
  pauseDownload: (id: string) => Promise<void>;
  resumeDownload: (id: string) => Promise<void>;
  cancelDownload: (id: string) => Promise<void>;
  removeDownload: (id: string) => Promise<void>;
  deleteDownloadedFile: (id: string) => Promise<void>;
  clearCompletedDownloads: () => Promise<void>;

  // Recycle Bin
  restoreFromRecycleBin: (binId: string) => Promise<void>;
  permanentDeleteRecycleItem: (binId: string) => Promise<void>;
  emptyRecycleBin: () => Promise<void>;

  // Productivity, AI & Tracking
  recordStudySession: (input: Omit<StudySession, 'id'>) => Promise<void>;
  addFlashcard: (input: Omit<FlashcardItem, 'id' | 'createdAt'>) => Promise<void>;
  updateFlashcard: (item: FlashcardItem) => Promise<void>;
  deleteFlashcard: (id: string) => Promise<void>;
  saveQuiz: (input: Omit<QuizItem, 'id' | 'createdAt'>) => Promise<QuizItem>;
  updateQuizScore: (quizId: string, score: number) => Promise<void>;
  addRevision: (input: Omit<RevisionItem, 'id' | 'createdAt'>) => Promise<void>;
  toggleRevision: (id: string) => Promise<void>;
  deleteRevision: (id: string) => Promise<void>;
  addExam: (input: Omit<ExamItem, 'id' | 'createdAt'>) => Promise<void>;
  deleteExam: (id: string) => Promise<void>;
  addLearningPath: (input: Omit<LearningPathItem, 'id' | 'createdAt'>) => Promise<void>;
  toggleLearningPathStep: (pathId: string, stepId: string) => Promise<void>;
  deleteLearningPath: (id: string) => Promise<void>;

  // Notifications
  pushNotification: (title: string, message: string, type?: AppNotification['type']) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Watch history & activity
  recordWatchProgress: (entry: Omit<WatchHistoryEntry, 'id' | 'watchedAt'>, minutesDelta?: number) => void;

  // Backup / Restore
  exportBackup: () => string;
  importBackup: (jsonText: string, mode: 'merge' | 'replace') => { ok: boolean; message: string };
  resetToDefaults: () => void;
}

const StudyHubContext = createContext<StudyHubContextValue | null>(null);

export const StudyHubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<StudyHubDatabase>(() => createInitialSeedData());
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNavState] = useState<NavSection>('overview');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [studioTarget, setStudioTarget] = useState<StudioLaunchTarget | null>(null);
  const [miniPlayerActive, setMiniPlayerActive] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [youtubeSearchQuery, setYoutubeSearchQuery] = useState('');

  // V2 store states
  const [watchLater, setWatchLater] = useState<WatchLaterItem[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [examSchedule, setExamSchedule] = useState<ExamItem[]>([]);
  const [recycleBin, setRecycleBin] = useState<RecycleBinItem[]>([]);
  const [learningPaths, setLearningPaths] = useState<LearningPathItem[]>([]);
  const [noteVersions, setNoteVersions] = useState<NoteVersion[]>([]);
  const downloadControllersRef = useRef<Record<string, { controller: AbortController; reason: 'pause' | 'cancel' }>>({});

  // Load IndexedDB v2 on mount
  useEffect(() => {
    let mounted = true;
    Promise.all([
      loadDatabase(),
      getAllFromStore<WatchLaterItem>('watchLater'),
      getAllFromStore<SearchHistoryItem>('searchHistory'),
      getAllFromStore<AppNotification>('notifications'),
      getAllFromStore<StoredFile>('files'),
      getAllFromStore<FolderItem>('folders'),
      getAllFromStore<DownloadItem>('downloads'),
      getAllFromStore<StudySession>('studySessions'),
      getAllFromStore<FlashcardItem>('flashcards'),
      getAllFromStore<QuizItem>('quizzes'),
      getAllFromStore<RevisionItem>('revisions'),
      getAllFromStore<ExamItem>('examSchedule'),
      getAllFromStore<RecycleBinItem>('recycleBin'),
      getAllFromStore<LearningPathItem>('learningPaths'),
      getAllFromStore<NoteVersion>('fileVersions'),
    ]).then(([loaded, wl, sh, notif, fl, fld, dl, ss, fc, qz, rev, ex, rb, lp, nv]) => {
      if (!mounted) return;
      setDb(loaded);
      setWatchLater(wl.sort((a, b) => b.addedAt.localeCompare(a.addedAt)));
      setSearchHistory(sh.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setNotifications(notif.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setFiles(fl.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setFolders(fld);
      setDownloads(dl.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setStudySessions(ss.sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
      setFlashcards(fc);
      setQuizzes(qz.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setRevisions(rev);
      setExamSchedule(ex.sort((a, b) => a.examDate.localeCompare(b.examDate)));
      setRecycleBin(rb.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt)));
      setLearningPaths(lp);
      setNoteVersions(nv.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

      if (loaded.resources.length > 0 && !studioTarget) {
        const last = loaded.watchHistory[0];
        if (last) {
          setStudioTarget({
            resourceId: last.resourceId,
            subjectId: last.subjectId,
            unitId: last.unitId,
            lectureIndex: last.playlistIndex,
            videoId: last.videoId,
          });
        } else {
          setStudioTarget({
            resourceId: loaded.resources[0].id,
            subjectId: loaded.resources[0].subjectId,
          });
        }
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync theme & accent to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (db.settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.dataset.accent = db.settings.accentTheme || 'blue';
  }, [db.settings.theme, db.settings.accentTheme]);

  const commit = useCallback((updater: (prev: StudyHubDatabase) => StudyHubDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      void saveDatabase(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const setActiveNav = useCallback(
    (nav: NavSection) => {
      setActiveNavState((prev) => {
        if (prev === 'studio' && nav !== 'studio' && studioTarget) {
          setMiniPlayerActive(true);
        }
        if (nav === 'studio') {
          setMiniPlayerActive(false);
        }
        return nav;
      });
    },
    [studioTarget]
  );

  const openInStudio = useCallback((target: StudioLaunchTarget) => {
    setStudioTarget(target);
    setMiniPlayerActive(false);
    setActiveNavState('studio');
  }, []);

  const pushNotification = useCallback(
    (title: string, message: string, type: AppNotification['type'] = 'info') => {
      const item: AppNotification = {
        id: createId('notif'),
        title,
        message,
        type,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [item, ...prev].slice(0, 40));
      void putInStore('notifications', item);
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      next.forEach((n) => void putInStore('notifications', n));
      return next;
    });
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    void clearStore('notifications');
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commit]
  );

  const toggleTheme = useCallback(() => {
    commit((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, [commit]);

  const markSubjectViewed = useCallback(
    (id: string) => {
      commit((prev) => {
        const list = [id, ...(prev.recentSubjectIds || []).filter((x) => x !== id)].slice(0, 6);
        return { ...prev, recentSubjectIds: list };
      });
    },
    [commit]
  );

  const addSubject = useCallback(
    (input: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = createId('subj');
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        subjects: [...prev.subjects, { ...input, id, createdAt: now, updatedAt: now }],
      }));
      return id;
    },
    [commit]
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<Subject>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: now } : s)),
      }));
    },
    [commit]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
      }));
    },
    [commit]
  );

  const addTopic = useCallback(
    (subjectId: string, unitId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            updatedAt: new Date().toISOString(),
            units: s.units.map((u) => {
              if (u.id !== unitId) return u;
              return {
                ...u,
                topics: [
                  ...u.topics,
                  {
                    id: createId('top'),
                    title: clean,
                    status: 'not_started',
                    order: u.topics.length + 1,
                  },
                ],
              };
            }),
          };
        }),
      }));
    },
    [commit]
  );

  const updateTopic = useCallback(
    (
      subjectId: string,
      unitId: string,
      topicId: string,
      patch: { title?: string; status?: ProgressStatus; notes?: string }
    ) => {
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            updatedAt: new Date().toISOString(),
            units: s.units.map((u) => {
              if (u.id !== unitId) return u;
              return {
                ...u,
                topics: u.topics.map((t) => (t.id === topicId ? { ...t, ...patch } : t)),
              };
            }),
          };
        }),
      }));
    },
    [commit]
  );

  const deleteTopic = useCallback(
    (subjectId: string, unitId: string, topicId: string) => {
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            updatedAt: new Date().toISOString(),
            units: s.units.map((u) => {
              if (u.id !== unitId) return u;
              return {
                ...u,
                topics: u.topics.filter((t) => t.id !== topicId),
              };
            }),
          };
        }),
      }));
    },
    [commit]
  );

  const updateUnit = useCallback(
    (subjectId: string, unitId: string, patch: { title?: string; description?: string }) => {
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          return {
            ...s,
            updatedAt: new Date().toISOString(),
            units: s.units.map((u) => (u.id === unitId ? { ...u, ...patch } : u)),
          };
        }),
      }));
    },
    [commit]
  );

  const hideFeedItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        hiddenFeedIds: Array.from(new Set([...(prev.hiddenFeedIds || []), id])),
      }));
    },
    [commit]
  );

  const addCustomFeedCategory = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      commit((prev) => ({
        ...prev,
        customFeedCategories: Array.from(new Set([...(prev.customFeedCategories || []), clean])),
      }));
    },
    [commit]
  );

  const moveToRecycleBin = useCallback(
    (itemType: RecycleBinItem['itemType'], title: string, payload: unknown) => {
      const binItem: RecycleBinItem = {
        id: createId('bin'),
        itemType,
        title,
        payload,
        deletedAt: new Date().toISOString(),
      };
      setRecycleBin((prev) => [binItem, ...prev]);
      void putInStore('recycleBin', binItem);
    },
    []
  );

  const addResource = useCallback(
    (input: Omit<YouTubeResource, 'id' | 'createdAt'>) => {
      const id = createId('res');
      const now = new Date().toISOString();
      commit((prev) => {
        const cleanChannel = input.channelName.trim();
        let channels = prev.channels;
        let resolvedChannelId = input.channelId;

        if (cleanChannel) {
          const existingIdx = channels.findIndex(
            (c) => c.name.toLowerCase() === cleanChannel.toLowerCase()
          );
          if (existingIdx >= 0) {
            const existing = channels[existingIdx];
            resolvedChannelId = existing.id;
            if (input.subjectId && !existing.subjectIds.includes(input.subjectId)) {
              channels = channels.map((c, idx) =>
                idx === existingIdx
                  ? { ...c, subjectIds: [...c.subjectIds, input.subjectId] }
                  : c
              );
            }
          } else {
            const newChId = createId('ch');
            resolvedChannelId = newChId;
            channels = [
              ...channels,
              {
                id: newChId,
                name: cleanChannel,
                teacherName: input.instructor || cleanChannel,
                description: `Auto-added from ${input.title}`,
                language: input.language,
                subjectIds: input.subjectId ? [input.subjectId] : [],
                rating: 5,
                notes: '',
                createdAt: now,
              },
            ];
          }
        }

        return {
          ...prev,
          channels,
          resources: [{ ...input, id, channelId: resolvedChannelId, createdAt: now }, ...prev.resources],
        };
      });
      return id;
    },
    [commit]
  );

  const updateResource = useCallback(
    (id: string, patch: Partial<YouTubeResource>) => {
      commit((prev) => ({
        ...prev,
        resources: prev.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    },
    [commit]
  );

  const deleteResource = useCallback(
    (id: string) => {
      const target = db.resources.find((r) => r.id === id);
      if (target) moveToRecycleBin('resource', target.title, target);
      commit((prev) => ({
        ...prev,
        resources: prev.resources.filter((r) => r.id !== id),
      }));
    },
    [commit, db.resources, moveToRecycleBin]
  );

  const addLectureToResource = useCallback(
    (resourceId: string, lecture: Omit<LectureItem, 'id'>) => {
      const newLec: LectureItem = { ...lecture, id: createId('lec') };
      commit((prev) => ({
        ...prev,
        resources: prev.resources.map((r) =>
          r.id === resourceId ? { ...r, lectures: [...r.lectures, newLec] } : r
        ),
      }));
    },
    [commit]
  );

  const toggleLectureCompleted = useCallback(
    (resourceId: string, lectureId: string, completed?: boolean) => {
      const today = todayIsoDate();
      commit((prev) => {
        let delta = 0;
        const resources = prev.resources.map((r) => {
          if (r.id !== resourceId) return r;
          return {
            ...r,
            lectures: r.lectures.map((l) => {
              if (l.id !== lectureId) return l;
              const nextVal = completed !== undefined ? completed : !l.completed;
              if (nextVal !== l.completed) delta = nextVal ? 1 : -1;
              return { ...l, completed: nextVal };
            }),
          };
        });

        let activityDays = prev.activityDays;
        if (delta !== 0) {
          const idx = activityDays.findIndex((d) => d.date === today);
          if (idx >= 0) {
            activityDays = activityDays.map((d, i) =>
              i === idx ? { ...d, lecturesCompleted: Math.max(0, d.lecturesCompleted + delta) } : d
            );
          } else if (delta > 0) {
            activityDays = [...activityDays, { date: today, minutesWatched: 0, lecturesCompleted: delta }];
          }
        }
        return { ...prev, resources, activityDays };
      });
    },
    [commit]
  );

  const setResourceLectures = useCallback(
    (resourceId: string, lectures: LectureItem[]) => {
      commit((prev) => ({
        ...prev,
        resources: prev.resources.map((r) => (r.id === resourceId ? { ...r, lectures } : r)),
      }));
    },
    [commit]
  );

  const toggleWatchLater = useCallback((item: Omit<WatchLaterItem, 'addedAt'>) => {
    setWatchLater((prev) => {
      const exists = prev.some((w) => w.id === item.id);
      if (exists) {
        void deleteFromStore('watchLater', item.id);
        return prev.filter((w) => w.id !== item.id);
      }
      const nextItem: WatchLaterItem = { ...item, addedAt: new Date().toISOString() };
      void putInStore('watchLater', nextItem);
      return [nextItem, ...prev];
    });
  }, []);

  const addSearchHistory = useCallback((query: string, filter: string) => {
    const clean = query.trim();
    if (!clean) return;
    const entry: SearchHistoryItem = {
      id: createId('sh'),
      query: clean,
      filter,
      createdAt: new Date().toISOString(),
    };
    setSearchHistory((prev) => {
      const filtered = prev.filter((s) => s.query.toLowerCase() !== clean.toLowerCase() || s.isSaved);
      return [entry, ...filtered].slice(0, 40);
    });
    void putInStore('searchHistory', entry);
  }, []);

  const toggleSavedSearch = useCallback((id: string) => {
    setSearchHistory((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const updated = { ...s, isSaved: !s.isSaved };
        void putInStore('searchHistory', updated);
        return updated;
      })
    );
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory((prev) => {
      const kept = prev.filter((s) => s.isSaved);
      void clearStore('searchHistory').then(() => {
        kept.forEach((s) => void putInStore('searchHistory', s));
      });
      return kept;
    });
  }, []);

  const addChannel = useCallback(
    (input: Omit<Channel, 'id' | 'createdAt'>) => {
      const id = createId('ch');
      commit((prev) => ({
        ...prev,
        channels: [...prev.channels, { ...input, id, createdAt: new Date().toISOString() }],
      }));
      return id;
    },
    [commit]
  );

  const updateChannel = useCallback(
    (id: string, patch: Partial<Channel>) => {
      commit((prev) => ({
        ...prev,
        channels: prev.channels.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },
    [commit]
  );

  const deleteChannel = useCallback(
    (id: string) => {
      const target = db.channels.find((c) => c.id === id);
      if (target) moveToRecycleBin('channel', target.name, target);
      commit((prev) => ({
        ...prev,
        channels: prev.channels.filter((c) => c.id !== id),
      }));
    },
    [commit, db.channels, moveToRecycleBin]
  );

  const addBook = useCallback(
    (input: Omit<Book, 'id' | 'createdAt'>) => {
      const id = createId('book');
      commit((prev) => ({
        ...prev,
        books: [{ ...input, id, createdAt: new Date().toISOString() }, ...prev.books],
      }));
      return id;
    },
    [commit]
  );

  const updateBook = useCallback(
    (id: string, patch: Partial<Book>) => {
      commit((prev) => ({
        ...prev,
        books: prev.books.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }));
    },
    [commit]
  );

  const deleteBook = useCallback(
    (id: string) => {
      const target = db.books.find((b) => b.id === id);
      if (target) moveToRecycleBin('book', target.title, target);
      commit((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== id),
      }));
    },
    [commit, db.books, moveToRecycleBin]
  );

  const addNote = useCallback(
    (input: Omit<StudyNote, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = createId('note');
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        notes: [{ ...input, id, createdAt: now, updatedAt: now }, ...prev.notes],
      }));
      return id;
    },
    [commit]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<StudyNote>) => {
      const existing = db.notes.find((n) => n.id === id);
      if (existing) {
        const version: NoteVersion = {
          id: createId('nv'),
          noteId: id,
          title: existing.title,
          content: existing.content,
          createdAt: new Date().toISOString(),
        };
        setNoteVersions((prev) => [version, ...prev].slice(0, 100));
        void putInStore('fileVersions', version);
      }
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)),
      }));
    },
    [commit, db.notes]
  );

  const deleteNote = useCallback(
    (id: string) => {
      const target = db.notes.find((n) => n.id === id);
      if (target) moveToRecycleBin('note', target.title, target);
      commit((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [commit, db.notes, moveToRecycleBin]
  );

  const addBookmark = useCallback(
    (input: Omit<Bookmark, 'id' | 'createdAt'>) => {
      const id = createId('bm');
      commit((prev) => ({
        ...prev,
        bookmarks: [{ ...input, id, createdAt: new Date().toISOString() }, ...prev.bookmarks],
      }));
      return id;
    },
    [commit]
  );

  const deleteBookmark = useCallback(
    (id: string) => {
      const target = db.bookmarks.find((b) => b.id === id);
      if (target) moveToRecycleBin('bookmark', target.title, target);
      commit((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.filter((b) => b.id !== id),
      }));
    },
    [commit, db.bookmarks, moveToRecycleBin]
  );

  const addPlannerTask = useCallback(
    (input: Omit<StudyPlanTask, 'id' | 'createdAt'>) => {
      const id = createId('task');
      commit((prev) => ({
        ...prev,
        plannerTasks: [{ ...input, id, createdAt: new Date().toISOString() }, ...prev.plannerTasks],
      }));
      return id;
    },
    [commit]
  );

  const togglePlannerTask = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
      }));
    },
    [commit]
  );

  const deletePlannerTask = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        plannerTasks: prev.plannerTasks.filter((t) => t.id !== id),
      }));
    },
    [commit]
  );

  const uploadLocalFile = useCallback(
    async (file: File, subjectId?: string, folderId?: string): Promise<StoredFile> => {
      const id = createId('file');
      const { backend, opfsPath } = await saveBinaryFile(id, file);
      const record: StoredFile = {
        id,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        subjectId,
        folderId,
        storageBackend: backend,
        opfsPath,
        createdAt: new Date().toISOString(),
      };
      setFiles((prev) => [record, ...prev]);
      await putInStore('files', record);
      pushNotification('File Saved Offline', `${file.name} stored in ${backend.toUpperCase()}.`, 'success');
      return record;
    },
    [pushNotification]
  );

  const deleteStoredFile = useCallback(
    async (fileId: string) => {
      const target = files.find((f) => f.id === fileId);
      if (!target) return;
      moveToRecycleBin('file', target.name, target);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      await deleteFromStore('files', fileId);
    },
    [files, moveToRecycleBin]
  );

  const createFolder = useCallback(async (name: string, subjectId?: string): Promise<FolderItem> => {
    const folder: FolderItem = {
      id: createId('fld'),
      name: name.trim(),
      subjectId,
      createdAt: new Date().toISOString(),
    };
    setFolders((prev) => [...prev, folder]);
    await putInStore('folders', folder);
    return folder;
  }, []);

  const deleteFolder = useCallback(async (folderId: string) => {
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    await deleteFromStore('folders', folderId);
  }, []);

  const startDownload = useCallback(
    async (input: { title: string; url: string; category: DownloadItem['category']; subjectId?: string; unitId?: string }) => {
      const id = createId('dl');
      const now = new Date().toISOString();
      const item: DownloadItem = {
        id,
        title: input.title,
        url: input.url,
        category: input.category,
        subjectId: input.subjectId,
        unitId: input.unitId,
        status: 'downloading',
        progress: 5,
        bytesDownloaded: 0,
        createdAt: now,
        updatedAt: now,
      };
      setDownloads((prev) => [item, ...prev]);
      await putInStore('downloads', item);

      const controller = new AbortController();
      downloadControllersRef.current[id] = { controller, reason: 'cancel' };

      try {
        const res = await fetch(input.url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const contentLength = Number(res.headers.get('content-length') || 0);
        const contentType = res.headers.get('content-type') || '';
        let blob: Blob;

        if (res.body) {
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let received = 0;
          let lastUpdate = Date.now();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              received += value.byteLength;
              const nowMs = Date.now();
              if (nowMs - lastUpdate > 250) {
                lastUpdate = nowMs;
                const pct = contentLength > 0 ? Math.min(96, Math.max(5, Math.round((received / contentLength) * 100))) : 55;
                setDownloads((prev) =>
                  prev.map((d) =>
                    d.id === id
                      ? {
                          ...d,
                          progress: pct,
                          bytesDownloaded: received,
                          sizeBytes: contentLength > 0 ? contentLength : d.sizeBytes,
                          updatedAt: new Date().toISOString(),
                        }
                      : d
                  )
                );
              }
            }
          }
          blob = new Blob(chunks as BlobPart[], { type: contentType || 'application/octet-stream' });
        } else {
          blob = await res.blob();
        }

        const resolvedMime =
          blob.type ||
          contentType ||
          (input.category === 'Video (MP4/WebM)'
            ? input.url.toLowerCase().includes('.webm')
              ? 'video/webm'
              : 'video/mp4'
            : input.category === 'Notes'
            ? 'text/plain'
            : input.category === 'PPT'
            ? 'application/vnd.ms-powerpoint'
            : 'application/pdf');

        const ext = resolvedMime.includes('webm')
          ? '.webm'
          : resolvedMime.includes('video/')
          ? '.mp4'
          : resolvedMime.includes('text/')
          ? '.txt'
          : resolvedMime.includes('powerpoint') || resolvedMime.includes('presentation')
          ? '.pptx'
          : '.pdf';

        const hasExt = /\.[a-z0-9]{2,5}$/i.test(input.title.trim());
        const fileName = hasExt ? input.title.trim() : `${input.title.trim()}${ext}`;

        const fileId = createId('file');
        const { backend, opfsPath } = await saveBinaryFile(fileId, blob);
        const fileRecord: StoredFile = {
          id: fileId,
          name: fileName,
          mimeType: resolvedMime,
          sizeBytes: blob.size,
          subjectId: input.subjectId,
          storageBackend: backend,
          opfsPath,
          createdAt: new Date().toISOString(),
        };
        setFiles((prev) => [fileRecord, ...prev]);
        await putInStore('files', fileRecord);

        const done: DownloadItem = {
          ...item,
          status: 'completed',
          progress: 100,
          bytesDownloaded: blob.size,
          sizeBytes: blob.size,
          mimeType: resolvedMime,
          fileId,
          updatedAt: new Date().toISOString(),
        };
        setDownloads((prev) => prev.map((d) => (d.id === id ? done : d)));
        await putInStore('downloads', done);
        pushNotification('Download Complete', `${fileName} saved for offline access.`, 'success');
      } catch (err) {
        const abortMeta = downloadControllersRef.current[id];
        if (err instanceof DOMException && err.name === 'AbortError') {
          const finalStatus = abortMeta?.reason === 'pause' ? ('paused' as const) : ('cancelled' as const);
          const updated: DownloadItem = {
            ...item,
            status: finalStatus,
            progress: finalStatus === 'cancelled' ? 0 : item.progress,
            updatedAt: new Date().toISOString(),
          };
          setDownloads((prev) => prev.map((d) => (d.id === id ? updated : d)));
          await putInStore('downloads', updated);
        } else {
          const failed: DownloadItem = {
            ...item,
            status: 'failed',
            progress: 0,
            error:
              err instanceof Error
                ? `${err.message} (CORS or network restriction on remote host)`
                : 'Download failed',
            updatedAt: new Date().toISOString(),
          };
          setDownloads((prev) => prev.map((d) => (d.id === id ? failed : d)));
          await putInStore('downloads', failed);
        }
      } finally {
        delete downloadControllersRef.current[id];
      }
    },
    [pushNotification]
  );

  const pauseDownload = useCallback(async (id: string) => {
    const entry = downloadControllersRef.current[id];
    if (entry) {
      entry.reason = 'pause';
      entry.controller.abort();
    }
    setDownloads((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const next = { ...d, status: 'paused' as const, updatedAt: new Date().toISOString() };
        void putInStore('downloads', next);
        return next;
      })
    );
  }, []);

  const cancelDownload = useCallback(async (id: string) => {
    const entry = downloadControllersRef.current[id];
    if (entry) {
      entry.reason = 'cancel';
      entry.controller.abort();
    }
    setDownloads((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const next = { ...d, status: 'cancelled' as const, progress: 0, updatedAt: new Date().toISOString() };
        void putInStore('downloads', next);
        return next;
      })
    );
  }, []);

  const resumeDownload = useCallback(
    async (id: string) => {
      const target = downloads.find((d) => d.id === id);
      if (!target) return;
      await deleteFromStore('downloads', id);
      setDownloads((prev) => prev.filter((d) => d.id !== id));
      await startDownload({
        title: target.title,
        url: target.url,
        category: target.category,
        subjectId: target.subjectId,
        unitId: target.unitId,
      });
    },
    [downloads, startDownload]
  );

  const removeDownload = useCallback(async (id: string) => {
    const entry = downloadControllersRef.current[id];
    if (entry) {
      entry.reason = 'cancel';
      entry.controller.abort();
    }
    setDownloads((prev) => prev.filter((d) => d.id !== id));
    await deleteFromStore('downloads', id);
  }, []);

  const deleteDownloadedFile = useCallback(
    async (id: string) => {
      const target = downloads.find((d) => d.id === id);
      if (target?.fileId) {
        await deleteStoredFile(target.fileId);
      }
      setDownloads((prev) => prev.filter((d) => d.id !== id));
      await deleteFromStore('downloads', id);
    },
    [downloads, deleteStoredFile]
  );

  const clearCompletedDownloads = useCallback(async () => {
    const toKeep = downloads.filter((d) => d.status !== 'completed');
    const toRemove = downloads.filter((d) => d.status === 'completed');
    setDownloads(toKeep);
    for (const d of toRemove) await deleteFromStore('downloads', d.id);
  }, [downloads]);

  const restoreFromRecycleBin = useCallback(
    async (binId: string) => {
      const item = recycleBin.find((b) => b.id === binId);
      if (!item) return;

      if (item.itemType === 'note') {
        commit((prev) => ({ ...prev, notes: [item.payload as StudyNote, ...prev.notes] }));
      } else if (item.itemType === 'resource') {
        commit((prev) => ({ ...prev, resources: [item.payload as YouTubeResource, ...prev.resources] }));
      } else if (item.itemType === 'book') {
        commit((prev) => ({ ...prev, books: [item.payload as Book, ...prev.books] }));
      } else if (item.itemType === 'bookmark') {
        commit((prev) => ({ ...prev, bookmarks: [item.payload as Bookmark, ...prev.bookmarks] }));
      } else if (item.itemType === 'channel') {
        commit((prev) => ({ ...prev, channels: [item.payload as Channel, ...prev.channels] }));
      } else if (item.itemType === 'file') {
        const f = item.payload as StoredFile;
        setFiles((prev) => [f, ...prev]);
        await putInStore('files', f);
      }

      setRecycleBin((prev) => prev.filter((b) => b.id !== binId));
      await deleteFromStore('recycleBin', binId);
    },
    [commit, recycleBin]
  );

  const permanentDeleteRecycleItem = useCallback(
    async (binId: string) => {
      const item = recycleBin.find((b) => b.id === binId);
      if (item && item.itemType === 'file') {
        const f = item.payload as StoredFile;
        await deleteBinaryFile(f.id, f.storageBackend);
      }
      setRecycleBin((prev) => prev.filter((b) => b.id !== binId));
      await deleteFromStore('recycleBin', binId);
    },
    [recycleBin]
  );

  const emptyRecycleBin = useCallback(async () => {
    for (const item of recycleBin) {
      if (item.itemType === 'file') {
        const f = item.payload as StoredFile;
        await deleteBinaryFile(f.id, f.storageBackend);
      }
    }
    setRecycleBin([]);
    await clearStore('recycleBin');
  }, [recycleBin]);

  const recordStudySession = useCallback(
    async (input: Omit<StudySession, 'id'>) => {
      const session: StudySession = { ...input, id: createId('sess') };
      setStudySessions((prev) => [session, ...prev]);
      await putInStore('studySessions', session);
      const today = todayIsoDate();
      commit((prev) => {
        const idx = prev.activityDays.findIndex((d) => d.date === today);
        const activityDays =
          idx >= 0
            ? prev.activityDays.map((d, i) =>
                i === idx
                  ? { ...d, minutesWatched: d.minutesWatched + input.durationMinutes }
                  : d
              )
            : [
                ...prev.activityDays,
                { date: today, minutesWatched: input.durationMinutes, lecturesCompleted: 0 },
              ];
        return { ...prev, activityDays };
      });
    },
    [commit]
  );

  const addFlashcard = useCallback(async (input: Omit<FlashcardItem, 'id' | 'createdAt'>) => {
    const fc: FlashcardItem = { ...input, id: createId('fc'), createdAt: new Date().toISOString() };
    setFlashcards((prev) => [fc, ...prev]);
    await putInStore('flashcards', fc);
  }, []);

  const updateFlashcard = useCallback(async (item: FlashcardItem) => {
    setFlashcards((prev) => prev.map((f) => (f.id === item.id ? item : f)));
    await putInStore('flashcards', item);
  }, []);

  const deleteFlashcard = useCallback(async (id: string) => {
    setFlashcards((prev) => prev.filter((f) => f.id !== id));
    await deleteFromStore('flashcards', id);
  }, []);

  const saveQuiz = useCallback(async (input: Omit<QuizItem, 'id' | 'createdAt'>) => {
    const q: QuizItem = { ...input, id: createId('quiz'), createdAt: new Date().toISOString() };
    setQuizzes((prev) => [q, ...prev]);
    await putInStore('quizzes', q);
    return q;
  }, []);

  const updateQuizScore = useCallback(async (quizId: string, score: number) => {
    setQuizzes((prev) =>
      prev.map((q) => {
        if (q.id !== quizId) return q;
        const next = { ...q, lastScore: score };
        void putInStore('quizzes', next);
        return next;
      })
    );
  }, []);

  const addRevision = useCallback(async (input: Omit<RevisionItem, 'id' | 'createdAt'>) => {
    const r: RevisionItem = { ...input, id: createId('rev'), createdAt: new Date().toISOString() };
    setRevisions((prev) => [r, ...prev]);
    await putInStore('revisions', r);
  }, []);

  const toggleRevision = useCallback(async (id: string) => {
    setRevisions((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, completed: !r.completed };
        void putInStore('revisions', next);
        return next;
      })
    );
  }, []);

  const deleteRevision = useCallback(async (id: string) => {
    setRevisions((prev) => prev.filter((r) => r.id !== id));
    await deleteFromStore('revisions', id);
  }, []);

  const addExam = useCallback(async (input: Omit<ExamItem, 'id' | 'createdAt'>) => {
    const ex: ExamItem = { ...input, id: createId('ex'), createdAt: new Date().toISOString() };
    setExamSchedule((prev) => [...prev, ex].sort((a, b) => a.examDate.localeCompare(b.examDate)));
    await putInStore('examSchedule', ex);
  }, []);

  const deleteExam = useCallback(async (id: string) => {
    setExamSchedule((prev) => prev.filter((e) => e.id !== id));
    await deleteFromStore('examSchedule', id);
  }, []);

  const addLearningPath = useCallback(async (input: Omit<LearningPathItem, 'id' | 'createdAt'>) => {
    const lp: LearningPathItem = { ...input, id: createId('lp'), createdAt: new Date().toISOString() };
    setLearningPaths((prev) => [lp, ...prev]);
    await putInStore('learningPaths', lp);
  }, []);

  const toggleLearningPathStep = useCallback(async (pathId: string, stepId: string) => {
    setLearningPaths((prev) =>
      prev.map((p) => {
        if (p.id !== pathId) return p;
        const next = {
          ...p,
          steps: p.steps.map((s) => (s.id === stepId ? { ...s, completed: !s.completed } : s)),
        };
        void putInStore('learningPaths', next);
        return next;
      })
    );
  }, []);

  const deleteLearningPath = useCallback(async (id: string) => {
    setLearningPaths((prev) => prev.filter((p) => p.id !== id));
    await deleteFromStore('learningPaths', id);
  }, []);

  const recordWatchProgress = useCallback(
    (entry: Omit<WatchHistoryEntry, 'id' | 'watchedAt'>, minutesDelta = 0) => {
      const now = new Date().toISOString();
      const today = todayIsoDate();
      commit((prev) => {
        const filtered = prev.watchHistory.filter(
          (w) =>
            !(
              w.resourceId === entry.resourceId &&
              w.videoId === entry.videoId &&
              w.playlistIndex === entry.playlistIndex
            )
        );
        const nextHistory: WatchHistoryEntry[] = [
          { ...entry, id: createId('wh'), watchedAt: now },
          ...filtered,
        ].slice(0, 40);

        let activityDays = prev.activityDays;
        if (minutesDelta > 0) {
          const idx = activityDays.findIndex((d) => d.date === today);
          if (idx >= 0) {
            activityDays = activityDays.map((d, i) =>
              i === idx ? { ...d, minutesWatched: d.minutesWatched + minutesDelta } : d
            );
          } else {
            activityDays = [...activityDays, { date: today, minutesWatched: minutesDelta, lecturesCompleted: 0 }];
          }
        }
        return { ...prev, watchHistory: nextHistory, activityDays };
      });

      // Also store resume position in v2 watchProgress store
      const key = entry.videoId || entry.resourceId;
      if (key) {
        void putInStore('watchProgress', {
          key,
          resourceId: entry.resourceId,
          timestampSec: entry.timestampSec,
          updatedAt: now,
        });
      }
    },
    [commit]
  );

  const exportBackup = useCallback(() => {
    return JSON.stringify(
      {
        ...db,
        v2: {
          watchLater,
          flashcards,
          quizzes,
          revisions,
          examSchedule,
          learningPaths,
          studySessions,
        },
      },
      null,
      2
    );
  }, [db, watchLater, flashcards, quizzes, revisions, examSchedule, learningPaths, studySessions]);

  const importBackup = useCallback(
    (jsonText: string, mode: 'merge' | 'replace'): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        const check = validateBackupPayload(parsed);
        if (!check.valid || !check.data) {
          return { ok: false, message: check.error || 'Invalid backup payload.' };
        }
        if (mode === 'replace') {
          commit(() => check.data!);
          return { ok: true, message: 'Backup restored successfully (replaced current workspace).' };
        }
        const { merged, addedCount, skippedDuplicates } = mergeWithDuplicateDetection(db, check.data);
        commit(() => merged);
        return {
          ok: true,
          message: `Merged backup: ${addedCount} new items added, ${skippedDuplicates} duplicates skipped.`,
        };
      } catch {
        return { ok: false, message: 'Could not parse JSON file. Please check the file format.' };
      }
    },
    [commit, db]
  );

  const resetToDefaults = useCallback(() => {
    const seed = createInitialSeedData();
    commit(() => seed);
  }, [commit]);

  const value = useMemo<StudyHubContextValue>(
    () => ({
      db,
      loading,
      activeNav,
      setActiveNav,
      selectedSubjectId,
      setSelectedSubjectId,
      studioTarget,
      openInStudio,
      miniPlayerActive,
      setMiniPlayerActive,
      commandPaletteOpen,
      setCommandPaletteOpen,
      quickAddOpen,
      setQuickAddOpen,
      youtubeSearchQuery,
      setYoutubeSearchQuery,
      watchLater,
      searchHistory,
      notifications,
      files,
      folders,
      downloads,
      studySessions,
      flashcards,
      quizzes,
      revisions,
      examSchedule,
      recycleBin,
      learningPaths,
      noteVersions,
      updateSettings,
      toggleTheme,
      addSubject,
      updateSubject,
      deleteSubject,
      markSubjectViewed,
      addTopic,
      updateTopic,
      deleteTopic,
      updateUnit,
      hideFeedItem,
      addCustomFeedCategory,
      addResource,
      updateResource,
      deleteResource,
      addLectureToResource,
      toggleLectureCompleted,
      setResourceLectures,
      toggleWatchLater,
      addSearchHistory,
      toggleSavedSearch,
      clearSearchHistory,
      addChannel,
      updateChannel,
      deleteChannel,
      addBook,
      updateBook,
      deleteBook,
      addNote,
      updateNote,
      deleteNote,
      addBookmark,
      deleteBookmark,
      addPlannerTask,
      togglePlannerTask,
      deletePlannerTask,
      uploadLocalFile,
      deleteStoredFile,
      createFolder,
      deleteFolder,
      startDownload,
      pauseDownload,
      resumeDownload,
      cancelDownload,
      removeDownload,
      deleteDownloadedFile,
      clearCompletedDownloads,
      restoreFromRecycleBin,
      permanentDeleteRecycleItem,
      emptyRecycleBin,
      recordStudySession,
      addFlashcard,
      updateFlashcard,
      deleteFlashcard,
      saveQuiz,
      updateQuizScore,
      addRevision,
      toggleRevision,
      deleteRevision,
      addExam,
      deleteExam,
      addLearningPath,
      toggleLearningPathStep,
      deleteLearningPath,
      pushNotification,
      markAllNotificationsRead,
      clearNotifications,
      recordWatchProgress,
      exportBackup,
      importBackup,
      resetToDefaults,
    }),
    [
      db,
      loading,
      activeNav,
      setActiveNav,
      selectedSubjectId,
      studioTarget,
      openInStudio,
      miniPlayerActive,
      commandPaletteOpen,
      quickAddOpen,
      youtubeSearchQuery,
      watchLater,
      searchHistory,
      notifications,
      files,
      folders,
      downloads,
      studySessions,
      flashcards,
      quizzes,
      revisions,
      examSchedule,
      recycleBin,
      learningPaths,
      noteVersions,
      updateSettings,
      toggleTheme,
      addSubject,
      updateSubject,
      deleteSubject,
      markSubjectViewed,
      addTopic,
      updateTopic,
      deleteTopic,
      updateUnit,
      hideFeedItem,
      addCustomFeedCategory,
      addResource,
      updateResource,
      deleteResource,
      addLectureToResource,
      toggleLectureCompleted,
      setResourceLectures,
      toggleWatchLater,
      addSearchHistory,
      toggleSavedSearch,
      clearSearchHistory,
      addChannel,
      updateChannel,
      deleteChannel,
      addBook,
      updateBook,
      deleteBook,
      addNote,
      updateNote,
      deleteNote,
      addBookmark,
      deleteBookmark,
      addPlannerTask,
      togglePlannerTask,
      deletePlannerTask,
      uploadLocalFile,
      deleteStoredFile,
      createFolder,
      deleteFolder,
      startDownload,
      pauseDownload,
      resumeDownload,
      cancelDownload,
      removeDownload,
      deleteDownloadedFile,
      clearCompletedDownloads,
      restoreFromRecycleBin,
      permanentDeleteRecycleItem,
      emptyRecycleBin,
      recordStudySession,
      addFlashcard,
      updateFlashcard,
      deleteFlashcard,
      saveQuiz,
      updateQuizScore,
      addRevision,
      toggleRevision,
      deleteRevision,
      addExam,
      deleteExam,
      addLearningPath,
      toggleLearningPathStep,
      deleteLearningPath,
      pushNotification,
      markAllNotificationsRead,
      clearNotifications,
      recordWatchProgress,
      exportBackup,
      importBackup,
      resetToDefaults,
    ]
  );

  return <StudyHubContext.Provider value={value}>{children}</StudyHubContext.Provider>;
};

export function useStudyHub(): StudyHubContextValue {
  const ctx = useContext(StudyHubContext);
  if (!ctx) {
    throw new Error('useStudyHub must be used within StudyHubProvider');
  }
  return ctx;
}
