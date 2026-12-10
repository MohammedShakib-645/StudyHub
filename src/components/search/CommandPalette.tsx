import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  FileText,
  GraduationCap,
  Layers,
  PlaySquare,
  Search,
  Tv,
  Video,
} from 'lucide-react';
import { useStudyHub } from '../../context/StudyHubContext';
import { EASE_PREMIUM } from '../ui/MotionPrimitives';

interface SearchResult {
  id: string;
  kind: 'Subject' | 'Unit' | 'Topic' | 'Playlist' | 'Lecture' | 'Channel' | 'Book' | 'Note';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    db,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveNav,
    setSelectedSubjectId,
    openInStudio,
  } = useStudyHub();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setCursor(0);
    }
  }, [commandPaletteOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    for (const s of db.subjects) {
      if (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) {
        list.push({
          id: `s_${s.id}`,
          kind: 'Subject',
          title: `${s.name} (${s.code})`,
          subtitle: `${s.units.length} units`,
          onSelect: () => {
            setSelectedSubjectId(s.id);
            setActiveNav('subjects');
          },
        });
      }
      for (const u of s.units) {
        if (q && u.title.toLowerCase().includes(q)) {
          list.push({
            id: `u_${u.id}`,
            kind: 'Unit',
            title: `Unit ${u.number}: ${u.title}`,
            subtitle: s.name,
            onSelect: () => {
              setSelectedSubjectId(s.id);
              setActiveNav('subjects');
            },
          });
        }
        for (const t of u.topics) {
          if (q && t.title.toLowerCase().includes(q)) {
            list.push({
              id: `t_${t.id}`,
              kind: 'Topic',
              title: t.title,
              subtitle: `${s.shortName} · Unit ${u.number}`,
              onSelect: () => {
                setSelectedSubjectId(s.id);
                setActiveNav('subjects');
              },
            });
          }
        }
      }
    }

    for (const r of db.resources) {
      const subj = db.subjects.find((s) => s.id === r.subjectId);
      if (
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.channelName.toLowerCase().includes(q) ||
        r.instructor.toLowerCase().includes(q)
      ) {
        list.push({
          id: `r_${r.id}`,
          kind: 'Playlist',
          title: r.title,
          subtitle: `${r.channelName} · ${subj?.shortName ?? 'General'}`,
          onSelect: () => openInStudio({ resourceId: r.id, subjectId: r.subjectId }),
        });
      }
      for (let i = 0; i < r.lectures.length; i++) {
        const l = r.lectures[i];
        if (q && l.title.toLowerCase().includes(q)) {
          list.push({
            id: `l_${l.id}`,
            kind: 'Lecture',
            title: l.title,
            subtitle: `${r.title} · ${r.channelName}`,
            onSelect: () =>
              openInStudio({
                resourceId: r.id,
                subjectId: r.subjectId,
                lectureIndex: i,
                videoId: l.videoId,
              }),
          });
        }
      }
    }

    for (const c of db.channels) {
      if (q && (c.name.toLowerCase().includes(q) || c.teacherName.toLowerCase().includes(q))) {
        list.push({
          id: `c_${c.id}`,
          kind: 'Channel',
          title: `${c.name} — ${c.teacherName}`,
          subtitle: `${c.language} · ${c.subjectIds.length} subjects`,
          onSelect: () => setActiveNav('channels'),
        });
      }
    }

    for (const b of db.books) {
      if (q && (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))) {
        list.push({
          id: `b_${b.id}`,
          kind: 'Book',
          title: b.title,
          subtitle: `${b.author} · ${b.category}`,
          onSelect: () => setActiveNav('books'),
        });
      }
    }

    for (const n of db.notes) {
      if (q && (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))) {
        list.push({
          id: `n_${n.id}`,
          kind: 'Note',
          title: n.title,
          subtitle: n.content.slice(0, 60),
          onSelect: () => setActiveNav('notes'),
        });
      }
    }

    return list.slice(0, 14);
  }, [db, query, openInStudio, setActiveNav, setSelectedSubjectId]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandPaletteOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(results.length - 1, c + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === 'Enter' && results[cursor]) {
      e.preventDefault();
      results[cursor].onSelect();
      setCommandPaletteOpen(false);
    }
  };

  const iconForKind = (kind: SearchResult['kind']) => {
    switch (kind) {
      case 'Subject':
        return <GraduationCap className="h-4 w-4 text-blue-500" />;
      case 'Unit':
      case 'Topic':
        return <Layers className="h-4 w-4 text-violet-500" />;
      case 'Playlist':
        return <Video className="h-4 w-4 text-rose-500" />;
      case 'Lecture':
        return <PlaySquare className="h-4 w-4 text-emerald-500" />;
      case 'Channel':
        return <Tv className="h-4 w-4 text-amber-500" />;
      case 'Book':
        return <BookOpen className="h-4 w-4 text-cyan-500" />;
      case 'Note':
        return <FileText className="h-4 w-4 text-indigo-400" />;
    }
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.18, ease: EASE_PREMIUM }}
            className="relative z-10 w-full max-w-xl surface-card rounded-xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--border-subtle)]">
              <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search subjects, units, topics, playlists, channels, books, notes..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <kbd className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                  No matching subjects, topics, playlists, or notes found.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => {
                      item.onSelect();
                      setCommandPaletteOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      idx === cursor ? 'bg-blue-500/10' : 'hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {iconForKind(item.kind)}
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                      {item.kind}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
