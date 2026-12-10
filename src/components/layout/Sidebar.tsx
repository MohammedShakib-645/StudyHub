import React from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Bot,
  Calendar,
  Clock,
  Cloud,
  Compass,
  Download,
  FileText,
  Flame,
  FolderOpen,
  GraduationCap,
  HardDrive,
  HelpCircle,
  History,
  Home,
  Layers,
  MessageSquareText,
  PenTool,
  PlaySquare,
  Repeat,
  Route,
  Settings,
  Sparkles,
  Timer,
  Trash2,
  Tv,
  Video,
} from 'lucide-react';
import { useStudyHub } from '../../context/StudyHubContext';
import type { NavSection } from '../../types/studyhub';
import { EASE_PREMIUM } from '../ui/MotionPrimitives';

export interface NavItemDef {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SIDEBAR_GROUPS: { title: string; items: NavItemDef[] }[] = [
  {
    title: 'HOME',
    items: [
      { id: 'overview', label: 'Dashboard', icon: Home },
      { id: 'explore', label: 'Explore', icon: Compass },
      { id: 'trending', label: 'Trending', icon: Flame },
    ],
  },
  {
    title: 'LEARNING',
    items: [
      { id: 'studio', label: 'Watch Studio', icon: PlaySquare },
      { id: 'smart_board', label: 'Smart Board', icon: PenTool },
      { id: 'subjects', label: 'Subjects', icon: GraduationCap },
      { id: 'courses', label: 'Courses', icon: Route },
      { id: 'channels', label: 'Channels', icon: Tv },
      { id: 'library', label: 'Playlists & Search', icon: Video },
    ],
  },
  {
    title: 'LIBRARY',
    items: [
      { id: 'watch_later', label: 'Watch Later', icon: Clock },
      { id: 'history', label: 'History', icon: History },
      { id: 'downloads', label: 'Downloads', icon: Download },
      { id: 'books', label: 'Books', icon: BookOpen },
      { id: 'documents', label: 'Documents & PDF', icon: FolderOpen },
    ],
  },
  {
    title: 'AI STUDY',
    items: [
      { id: 'ai_assistant', label: 'AI Assistant', icon: Bot },
      { id: 'pdf_chat', label: 'PDF Chat', icon: MessageSquareText },
      { id: 'quiz_gen', label: 'Quiz Generator', icon: HelpCircle },
      { id: 'flashcards', label: 'Flashcards', icon: Layers },
      { id: 'summarizer', label: 'Summarizer', icon: Sparkles },
    ],
  },
  {
    title: 'PRODUCTIVITY',
    items: [
      { id: 'planner', label: 'Planner', icon: Calendar },
      { id: 'calendar', label: 'Calendar', icon: Calendar },
      { id: 'pomodoro', label: 'Pomodoro', icon: Timer },
      { id: 'revision', label: 'Revision', icon: Repeat },
    ],
  },
  {
    title: 'TRACKING',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'achievements', label: 'Achievements', icon: Award },
      { id: 'study_history', label: 'Study History', icon: History },
    ],
  },
  {
    title: 'PERSONAL',
    items: [
      { id: 'notes', label: 'Notes', icon: FileText },
      { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
      { id: 'storage', label: 'Storage', icon: HardDrive },
      { id: 'recycle_bin', label: 'Recycle Bin', icon: Trash2 },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'backup', label: 'Backup & Sync', icon: Cloud },
    ],
  },
];

export const NAV_ITEMS: NavItemDef[] = SIDEBAR_GROUPS.flatMap((g) => g.items);

export const Sidebar: React.FC = () => {
  const { db, activeNav, setActiveNav } = useStudyHub();
  const collapsed = db.settings.sidebarCollapsed;

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 236 }}
      transition={{ duration: 0.2, ease: EASE_PREMIUM }}
      className="hidden lg:flex flex-col shrink-0 h-[calc(100vh-3.5rem)] sticky top-14 bg-[var(--bg-canvas)] border-r border-[var(--border-subtle)] select-none z-20 overflow-y-auto"
    >
      <div className="py-2.5 px-2 space-y-3">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title} className="space-y-0.5">
            {!collapsed && (
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center py-2.5 px-1' : 'gap-3 px-3 h-8.5'
                  } rounded-lg text-[13px] transition-colors ${
                    active
                      ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-blue-400' : 'text-[var(--text-secondary)]'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}

        {!collapsed && (
          <div className="mt-4 mx-1 p-3 rounded-xl bg-gradient-to-br from-blue-600/20 via-indigo-600/15 to-violet-600/20 border border-blue-500/25 flex items-center gap-2.5">
            <img
              src="/studyhub-logo.jpg"
              alt="StudyHub"
              className="h-10 w-10 rounded-xl object-contain bg-white p-0.5 shadow-md shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--text-primary)] truncate">StudyHub</div>
              <div className="text-[10px] text-[var(--text-muted)] truncate">
                by Mohammed Shakib
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
};
