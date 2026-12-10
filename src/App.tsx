import React, { Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { StudyHubProvider, useStudyHub } from './context/StudyHubContext';
import { TopHeader } from './components/layout/TopHeader';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { CommandPalette } from './components/search/CommandPalette';
import { QuickAddResourceModal } from './components/modals/QuickAddResourceModal';
import { FloatingMiniPlayer } from './components/studio/FloatingMiniPlayer';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { PageTransition } from './components/ui/MotionPrimitives';

const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const SubjectsPage = lazy(() => import('./pages/SubjectsPage').then((m) => ({ default: m.SubjectsPage })));
const LearningStudioPage = lazy(() => import('./pages/LearningStudioPage').then((m) => ({ default: m.LearningStudioPage })));
const SmartBoardPage = lazy(() => import('./pages/SmartBoardPage').then((m) => ({ default: m.SmartBoardPage })));
const YouTubeLibraryPage = lazy(() => import('./pages/YouTubeLibraryPage').then((m) => ({ default: m.YouTubeLibraryPage })));
const ChannelsPage = lazy(() => import('./pages/ChannelsPage').then((m) => ({ default: m.ChannelsPage })));
const BooksPage = lazy(() => import('./pages/BooksPage').then((m) => ({ default: m.BooksPage })));
const NotesPage = lazy(() => import('./pages/NotesPage').then((m) => ({ default: m.NotesPage })));
const BookmarksPage = lazy(() => import('./pages/BookmarksPage').then((m) => ({ default: m.BookmarksPage })));
const PlannerPage = lazy(() => import('./pages/PlannerPage').then((m) => ({ default: m.PlannerPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const WatchLaterPage = lazy(() => import('./pages/LibraryViewsPage').then((m) => ({ default: m.WatchLaterPage })));
const WatchHistoryPage = lazy(() => import('./pages/LibraryViewsPage').then((m) => ({ default: m.WatchHistoryPage })));
const DownloadsPage = lazy(() => import('./pages/DownloadsPage').then((m) => ({ default: m.DownloadsPage })));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })));
const StoragePage = lazy(() => import('./pages/StorageAndBinPage').then((m) => ({ default: m.StoragePage })));
const RecycleBinPage = lazy(() => import('./pages/StorageAndBinPage').then((m) => ({ default: m.RecycleBinPage })));
const AiStudyPage = lazy(() => import('./pages/AiStudyPage').then((m) => ({ default: m.AiStudyPage })));
const PomodoroPage = lazy(() => import('./pages/ProductivitySuitePage').then((m) => ({ default: m.PomodoroPage })));
const RevisionAndExamsPage = lazy(() => import('./pages/ProductivitySuitePage').then((m) => ({ default: m.RevisionAndExamsPage })));
const AchievementsPage = lazy(() => import('./pages/ProductivitySuitePage').then((m) => ({ default: m.AchievementsPage })));
const CoursesPage = lazy(() => import('./pages/ProductivitySuitePage').then((m) => ({ default: m.CoursesPage })));

const StudyHubShell: React.FC = () => {
  const { activeNav, loading, quickAddOpen, setQuickAddOpen, setYoutubeSearchQuery } =
    useStudyHub();
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

  const renderPage = () => {
    switch (activeNav) {
      case 'overview':
        return <OverviewPage mode="dashboard" />;
      case 'explore':
        return <OverviewPage mode="explore" />;
      case 'trending':
        return <OverviewPage mode="trending" />;
      case 'studio':
        return <LearningStudioPage />;
      case 'smart_board':
        return <SmartBoardPage />;
      case 'subjects':
        return <SubjectsPage />;
      case 'courses':
        return <CoursesPage />;
      case 'channels':
        return <ChannelsPage />;
      case 'library':
        return <YouTubeLibraryPage />;
      case 'watch_later':
        return <WatchLaterPage />;
      case 'history':
        return <WatchHistoryPage />;
      case 'downloads':
        return <DownloadsPage />;
      case 'books':
        return <BooksPage />;
      case 'documents':
        return <DocumentsPage />;
      case 'ai_assistant':
        return <AiStudyPage initialTab="assistant" />;
      case 'pdf_chat':
        return <AiStudyPage initialTab="pdf_chat" />;
      case 'quiz_gen':
        return <AiStudyPage initialTab="quiz_gen" />;
      case 'flashcards':
        return <AiStudyPage initialTab="flashcards" />;
      case 'summarizer':
        return <AiStudyPage initialTab="summarizer" />;
      case 'planner':
      case 'calendar':
        return <PlannerPage />;
      case 'pomodoro':
        return <PomodoroPage />;
      case 'revision':
        return <RevisionAndExamsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'achievements':
      case 'study_history':
        return <AchievementsPage />;
      case 'notes':
        return <NotesPage />;
      case 'bookmarks':
        return <BookmarksPage />;
      case 'storage':
        return <StoragePage />;
      case 'recycle_bin':
        return <RecycleBinPage />;
      case 'settings':
      case 'backup':
        return <SettingsPage />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col relative overflow-x-clip">
        <TopHeader
          onSearchSubmit={(q) => setYoutubeSearchQuery(q)}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
        />

        <div className="flex flex-1 min-w-0">
          <Sidebar />

          <div className="flex-1 flex flex-col min-w-0">
            <MobileNav
              drawerOpen={mobileDrawerOpen}
              onCloseDrawer={() => setMobileDrawerOpen(false)}
            />

            <main className="flex-1 pb-20 lg:pb-8">
              <ErrorBoundary>
                {loading ? (
                  <div className="p-8 max-w-7xl mx-auto space-y-4">
                    <div className="h-8 w-56 rounded-lg bg-[var(--bg-elevated)] animate-pulse" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-28 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
                      ))}
                    </div>
                  </div>
                ) : (
                  <Suspense
                    fallback={
                      <div className="p-8 max-w-7xl mx-auto">
                        <div className="h-48 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
                      </div>
                    }
                  >
                    <AnimatePresence mode="wait">
                      <PageTransition pageKey={activeNav}>{renderPage()}</PageTransition>
                    </AnimatePresence>
                  </Suspense>
                )}
              </ErrorBoundary>
            </main>
          </div>
        </div>

        <FloatingMiniPlayer />
        <CommandPalette />
        <QuickAddResourceModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      </div>
    </MotionConfig>
  );
};

export function App() {
  return (
    <StudyHubProvider>
      <StudyHubShell />
    </StudyHubProvider>
  );
}

export default App;
