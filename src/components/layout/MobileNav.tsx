import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useStudyHub } from '../../context/StudyHubContext';
import type { NavSection } from '../../types/studyhub';
import { NAV_ITEMS } from './Sidebar';
import { EASE_PREMIUM } from '../ui/MotionPrimitives';

const BOTTOM_TABS: NavSection[] = ['overview', 'studio', 'library', 'subjects', 'channels'];

export const MobileNav: React.FC<{
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}> = ({ drawerOpen, onCloseDrawer }) => {
  const { db, activeNav, setActiveNav } = useStudyHub();

  return (
    <>
      {/* Slide-over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseDrawer}
              className="fixed inset-0 bg-black/60"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: EASE_PREMIUM }}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">StudyHub</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{db.settings.semester}</div>
                </div>
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveNav(item.id);
                        onCloseDrawer();
                      }}
                      className={`w-full flex items-center gap-3 px-3 h-10 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md grid grid-cols-5 px-1">
        {BOTTOM_TABS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = activeNav === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveNav(id)}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                active ? 'text-blue-500' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="truncate max-w-[64px]">
                {id === 'studio'
                  ? 'Studio'
                  : id === 'library'
                  ? 'Search'
                  : id === 'subjects'
                  ? 'Subjects'
                  : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
