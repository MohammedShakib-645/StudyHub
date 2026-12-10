export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';

export type NavSection =
  | 'overview'
  | 'explore'
  | 'trending'
  | 'studio'
  | 'smart_board'
  | 'subjects'
  | 'courses'
  | 'channels'
  | 'library'
  | 'watch_later'
  | 'history'
  | 'downloads'
  | 'books'
  | 'documents'
  | 'ai_assistant'
  | 'pdf_chat'
  | 'quiz_gen'
  | 'flashcards'
  | 'summarizer'
  | 'planner'
  | 'calendar'
  | 'pomodoro'
  | 'revision'
  | 'analytics'
  | 'achievements'
  | 'study_history'
  | 'notes'
  | 'bookmarks'
  | 'storage'
  | 'recycle_bin'
  | 'settings'
  | 'backup'
  | 'admin';

export type LanguageOption = 'Hindi' | 'English' | 'Hinglish';
export type CustomThemeAccent = 'blue' | 'violet' | 'emerald' | 'amber' | 'rose';
export type AiProviderType = 'gemini' | 'openai' | 'ollama';

export interface Topic {
  id: string;
  title: string;
  status: ProgressStatus;
  order: number;
  notes?: string;
}

export interface Unit {
  id: string;
  number: number;
  title: string;
  description?: string;
  topics: Topic[];
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  code: string;
  semester: string;
  description: string;
  accentColor: 'blue' | 'violet' | 'indigo' | 'cyan' | 'emerald';
  prerequisites?: string[];
  units: Unit[];
  createdAt: string;
  updatedAt: string;
}

export interface Channel {
  id: string;
  name: string;
  teacherName: string;
  description: string;
  language: LanguageOption;
  url?: string;
  subjectIds: string[];
  category?: string;
  isFavorite?: boolean;
  rating: number;
  notes: string;
  createdAt: string;
}

export interface LectureItem {
  id: string;
  title: string;
  videoId?: string;
  playlistIndex?: number;
  duration?: string;
  completed: boolean;
  lastPositionSec?: number;
}

export interface YouTubeResource {
  id: string;
  type: 'playlist' | 'video';
  title: string;
  url: string;
  playlistId?: string;
  videoId?: string;
  channelId?: string;
  channelName: string;
  instructor: string;
  subjectId: string;
  unitId?: string;
  topicId?: string;
  language: LanguageOption;
  notes: string;
  lectures: LectureItem[];
  isPrimary?: boolean;
  tags?: string[];
  createdAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  edition: string;
  publisher: string;
  subjectId: string;
  category: 'Primary Textbook' | 'Reference Book' | 'Workbook';
  resourceUrl?: string;
  notes: string;
  createdAt: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  resourceId?: string;
  lectureId?: string;
  timestampSec?: number;
  color?: 'default' | 'blue' | 'violet' | 'emerald' | 'amber' | 'rose';
  attachmentIds?: string[];
  sketchDataUrl?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface NoteVersion {
  id: string;
  noteId: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  videoId?: string;
  playlistId?: string;
  resourceId?: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  note?: string;
  createdAt: string;
}

export interface StudyPlanTask {
  id: string;
  title: string;
  subjectId?: string;
  unitId?: string;
  targetDate: string;
  goalType: 'daily' | 'weekly' | 'monthly';
  completed: boolean;
  durationMinutes?: number;
  createdAt: string;
}

export interface WatchHistoryEntry {
  id: string;
  resourceId: string;
  lectureId?: string;
  videoId?: string;
  playlistId?: string;
  playlistIndex?: number;
  title: string;
  channelName?: string;
  thumbnailUrl?: string;
  subjectId: string;
  unitId?: string;
  timestampSec: number;
  watchedAt: string;
}

export interface StudyActivityDay {
  date: string;
  minutesWatched: number;
  lecturesCompleted: number;
}

export interface StoredFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  subjectId?: string;
  folderId?: string;
  storageBackend: 'opfs' | 'idb_blob';
  opfsPath?: string;
  hash?: string;
  lastOpenedAt?: string;
  createdAt: string;
}

export interface FolderItem {
  id: string;
  name: string;
  subjectId?: string;
  parentId?: string;
  createdAt: string;
}

export interface DownloadItem {
  id: string;
  title: string;
  url: string;
  category: 'PDF' | 'PPT' | 'Notes' | 'Study Material' | 'Video (MP4/WebM)' | 'Media';
  subjectId?: string;
  unitId?: string;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  bytesDownloaded?: number;
  sizeBytes?: number;
  mimeType?: string;
  fileId?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WatchLaterItem {
  id: string;
  videoId?: string;
  playlistId?: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  duration?: string;
  url: string;
  subjectId?: string;
  addedAt: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  filter: string;
  isSaved?: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
  createdAt: string;
}

export interface StudySession {
  id: string;
  subjectId?: string;
  mode: 'pomodoro' | 'focus' | 'watch';
  durationMinutes: number;
  startedAt: string;
  endedAt: string;
}

export interface FlashcardItem {
  id: string;
  subjectId?: string;
  front: string;
  back: string;
  mastery: 'new' | 'learning' | 'mastered';
  nextReviewAt: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface QuizItem {
  id: string;
  title: string;
  subjectId?: string;
  questions: QuizQuestion[];
  lastScore?: number;
  createdAt: string;
}

export interface RevisionItem {
  id: string;
  title: string;
  subjectId?: string;
  dueDate: string;
  intervalDays: number;
  completed: boolean;
  createdAt: string;
}

export interface ExamItem {
  id: string;
  title: string;
  subjectId?: string;
  examDate: string;
  type: 'Mid-Sem' | 'End-Sem' | 'Assignment' | 'Quiz' | 'Lab';
  notes?: string;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  mode: 'assistant' | 'pdf_chat' | 'code' | 'mindmap' | 'summary';
  fileId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  createdAt: string;
}

export interface RecycleBinItem {
  id: string;
  itemType: 'note' | 'resource' | 'book' | 'bookmark' | 'file' | 'channel';
  title: string;
  payload: unknown;
  deletedAt: string;
}

export interface LearningPathItem {
  id: string;
  title: string;
  subjectId?: string;
  steps: { id: string; title: string; completed: boolean }[];
  createdAt: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  accentTheme: CustomThemeAccent;
  semester: string;
  studentName: string;
  youtubeApiKey: string;
  aiProvider: AiProviderType;
  aiApiKey: string;
  aiModel: string;
  ollamaUrl: string;
  storageLimitMb: number;
  cloudSyncEndpoint: string;
  lastSyncedAt?: string;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
}

export interface StudyHubDatabase {
  version: number;
  subjects: Subject[];
  channels: Channel[];
  resources: YouTubeResource[];
  books: Book[];
  notes: StudyNote[];
  bookmarks: Bookmark[];
  plannerTasks: StudyPlanTask[];
  watchHistory: WatchHistoryEntry[];
  activityDays: StudyActivityDay[];
  hiddenFeedIds?: string[];
  recentSubjectIds?: string[];
  customFeedCategories?: string[];
  settings: AppSettings;
}
