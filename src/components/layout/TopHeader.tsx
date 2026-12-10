import React, { useEffect, useRef, useState } from 'react';
import { Bell, Menu, Mic, Moon, Plus, Search, Sun, WifiOff } from 'lucide-react';
import { useStudyHub } from '../../context/StudyHubContext';
import { getYouTubeSuggestions } from '../../services/youtubeSearch';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';

export const TopHeader: React.FC<{
  onSearchSubmit: (query: string) => void;
  onOpenMobileMenu: () => void;
}> = ({ onSearchSubmit, onOpenMobileMenu }) => {
  const {
    db,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
    updateSettings,
    toggleTheme,
    setActiveNav,
    setCommandPaletteOpen,
    setQuickAddOpen,
  } = useStudyHub();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const containerRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      getYouTubeSuggestions(query).then((list) => {
        setSuggestions(list);
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const submitQuery = (q: string) => {
    if (!q.trim()) return;
    setQuery(q.trim());
    setShowSuggestions(false);
    onSearchSubmit(q.trim());
    setActiveNav('library');
  };

  const { listening, interimText, voiceError, toggleListening } = useVoiceSearch((spoken) => {
    submitQuery(spoken);
  });

  return (
    <header className="sticky top-0 z-40 h-14 w-full bg-[var(--bg-canvas)]/85 backdrop-blur-xl border-b border-[var(--border-subtle)] px-2.5 sm:px-5 flex items-center justify-between gap-2 sm:gap-3">
      {/* Left: Hamburger + Brand */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="lg:hidden flex h-9 w-9 rounded-full items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => updateSettings({ sidebarCollapsed: !db.settings.sidebarCollapsed })}
          aria-label="Toggle sidebar"
          className="hidden lg:flex h-9 w-9 rounded-full items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setActiveNav('overview')}
          className="flex items-center gap-2 group"
        >
          <img
            src="/studyhub-logo.jpg"
            alt="StudyHub"
            className="h-8.5 w-8.5 rounded-lg object-contain bg-white p-0.5 shadow-md ring-1 ring-blue-500/30"
          />
          <span className="hidden xs:inline sm:inline text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)]">
            StudyHub
          </span>
        </button>
      </div>

      {/* Center: YouTube-style Rounded Search Bar with Live Autocomplete & Voice Mic */}
      <form
        ref={containerRef}
        onSubmit={(e) => {
          e.preventDefault();
          submitQuery(query);
        }}
        className="relative flex-1 min-w-0 max-w-2xl flex items-center gap-1.5 sm:gap-2"
      >
        <div className="flex w-full items-center h-9 sm:h-9.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 overflow-hidden transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
          <input
            type="text"
            value={listening && interimText ? interimText : query}
            onFocus={() => setShowSuggestions(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder={listening ? 'Listening... speak now' : 'Search YouTube...'}
            className="flex-1 min-w-0 h-full pl-3 sm:pl-4 pr-1.5 bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search YouTube"
            className="h-full px-3 sm:px-5 bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] border-l border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] transition-colors shrink-0"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={toggleListening}
          aria-label={listening ? 'Stop voice search' : 'Search with your voice'}
          title={voiceError || (listening ? 'Listening... click to stop' : 'Search with your voice')}
          className={`h-9 w-9 sm:h-9.5 sm:w-9.5 rounded-full flex items-center justify-center shrink-0 transition-all ${
            listening
              ? 'bg-blue-600 text-white ring-4 ring-blue-500/30 animate-pulse'
              : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
          }`}
        >
          <Mic className="h-4 w-4" />
        </button>

        {voiceError && (
          <div className="absolute top-11 right-0 z-50 rounded-lg border border-rose-500/30 bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] text-rose-400 shadow-lg">
            {voiceError}
          </div>
        )}

        {/* Autocomplete Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-11 left-0 right-0 z-50 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl py-1.5 overflow-hidden">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => submitQuery(s)}
                className="w-full flex items-center gap-3 px-4 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <Search className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                <span className="truncate">{s}</span>
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Right: Actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {!isOnline && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-[11px] font-medium text-amber-400">
            <WifiOff className="h-3 w-3" />
            <span className="hidden sm:inline">Offline</span>
          </span>
        )}

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Quick Jump (Ctrl+K)"
          className="hidden md:inline-flex items-center gap-1.5 h-8.5 px-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <span>Jump</span>
          <kbd className="text-[10px] font-mono opacity-75">⌘K</kbd>
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              if (!notifOpen && unreadCount > 0) markAllNotificationsRead();
            }}
            aria-label="Notifications"
            className="relative h-8.5 w-8.5 sm:h-9 sm:w-9 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-500" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 w-72 sm:w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle)]">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Notifications ({notifications.length})
                </span>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearNotifications}
                    className="text-[11px] text-blue-400 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[var(--text-muted)]">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div key={n.id} className="p-3 text-xs">
                      <div className="font-medium text-[var(--text-primary)]">{n.title}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setQuickAddOpen(true)}
          aria-label="Add Resource"
          className="inline-flex items-center justify-center gap-1.5 h-8.5 w-8.5 sm:w-auto sm:px-3 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={`Switch to ${db.settings.theme === 'dark' ? 'light' : 'dark'} mode`}
          className="h-8.5 w-8.5 sm:h-9 sm:w-9 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
        >
          {db.settings.theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>
      </div>
    </header>
  );
};
