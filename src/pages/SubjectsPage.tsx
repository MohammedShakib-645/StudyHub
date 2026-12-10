import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  Edit3,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { ProgressStatus } from '../types/studyhub';
import { getSubjectProgress, getUnitProgress } from '../utils/progress';
import { AnimatedProgressBar, EASE_PREMIUM, ModalShell } from '../components/ui/MotionPrimitives';

const STATUS_CYCLE: Record<ProgressStatus, ProgressStatus> = {
  not_started: 'in_progress',
  in_progress: 'completed',
  completed: 'not_started',
};

export const SubjectsPage: React.FC = () => {
  const {
    db,
    selectedSubjectId,
    setSelectedSubjectId,
    addTopic,
    updateTopic,
    deleteTopic,
    addSubject,
    openInStudio,
    setQuickAddOpen,
  } = useStudyHub();

  const activeSubject =
    db.subjects.find((s) => s.id === selectedSubjectId) || db.subjects[0] || null;

  const [expandedUnitIds, setExpandedUnitIds] = useState<Record<string, boolean>>({});
  const [newTopicInputs, setNewTopicInputs] = useState<Record<string, string>>({});
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);

  // New subject modal state
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjDesc, setSubjDesc] = useState('');

  const toggleUnit = (unitId: string) => {
    setExpandedUnitIds((prev) => ({
      ...prev,
      [unitId]: prev[unitId] === undefined ? false : !prev[unitId],
    }));
  };

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjName.trim() || !subjCode.trim()) return;
    const short = subjName
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 4);
    const id = addSubject({
      name: subjName.trim(),
      shortName: short || 'SUBJ',
      code: subjCode.trim().toUpperCase(),
      semester: db.settings.semester,
      description: subjDesc.trim() || 'Custom semester subject.',
      accentColor: 'blue',
      units: [1, 2, 3, 4, 5].map((n) => ({
        id: `${subjCode.trim().toLowerCase()}_u${n}_${Date.now()}`,
        number: n,
        title: `Unit ${n}`,
        topics: [],
      })),
    });
    setSelectedSubjectId(id);
    setSubjName('');
    setSubjCode('');
    setSubjDesc('');
    setAddSubjectOpen(false);
  };

  if (!activeSubject) return null;

  const subjectProgress = getSubjectProgress(activeSubject);
  const subjectPlaylists = db.resources.filter((r) => r.subjectId === activeSubject.id);
  const subjectBooks = db.books.filter((b) => b.subjectId === activeSubject.id);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Subject Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {db.subjects.map((s) => {
            const active = s.id === activeSubject.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSubjectId(s.id)}
                className={`h-9 px-3.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-mono mr-1.5 opacity-80">{s.shortName}</span>
                <span className="hidden sm:inline">{s.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setAddSubjectOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Subject
        </button>
      </div>

      {/* Subject Overview Card */}
      <div className="surface-card rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-xs font-mono text-blue-400">
                {activeSubject.code}
              </span>
              <span className="text-xs text-[var(--text-muted)]">{activeSubject.semester}</span>
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {activeSubject.name}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)] max-w-2xl">
              {activeSubject.description}
            </p>
          </div>

          <div className="text-right">
            <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {subjectProgress.percentage}%
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              {subjectProgress.completedTopics}/{subjectProgress.totalTopics} topics completed
            </div>
          </div>
        </div>

        <AnimatedProgressBar value={subjectProgress.percentage} />

        {/* Linked Playlists & Books Strip */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          {subjectPlaylists.map((res) => (
            <button
              key={res.id}
              type="button"
              onClick={() => openInStudio({ resourceId: res.id, subjectId: activeSubject.id })}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
            >
              <Play className="h-3 w-3 fill-current" />
              {res.title} ({res.channelName})
            </button>
          ))}
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Playlist
          </button>
          {subjectBooks.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] ml-auto">
              <BookOpen className="h-3.5 w-3.5" />
              {subjectBooks.length} textbook{subjectBooks.length > 1 ? 's' : ''} linked
            </span>
          )}
        </div>
      </div>

      {/* 5 Units Accordion */}
      <div className="space-y-3">
        {activeSubject.units.map((unit) => {
          const isOpen = expandedUnitIds[unit.id] ?? unit.number === 1;
          const up = getUnitProgress(unit);

          return (
            <div key={unit.id} className="surface-card rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => toggleUnit(unit.id)}
                className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[var(--bg-elevated)]/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-mono text-[var(--text-secondary)]">
                      UNIT {unit.number}
                    </span>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {unit.title}
                    </h3>
                    {up.isCompleted && up.totalTopics > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Done
                      </span>
                    )}
                  </div>
                  {unit.description && (
                    <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
                      {unit.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden sm:block w-28">
                    <AnimatedProgressBar
                      value={up.percentage}
                      barClassName={up.isCompleted ? 'bg-emerald-500' : 'bg-blue-500'}
                    />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                    {up.completedTopics}/{up.totalTopics}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--text-muted)] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: EASE_PREMIUM }}
                    className="overflow-hidden border-t border-[var(--border-subtle)]"
                  >
                    <div className="p-4 sm:p-5 space-y-2">
                      {unit.topics.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)] py-2">
                          No topics added yet for this unit.
                        </p>
                      ) : (
                        unit.topics.map((topic) => {
                          const isEditing = editingTopicId === topic.id;
                          return (
                            <div
                              key={topic.id}
                              className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3 py-2.5 group"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <button
                                  type="button"
                                  title="Cycle status: Not Started -> In Progress -> Completed"
                                  onClick={() =>
                                    updateTopic(activeSubject.id, unit.id, topic.id, {
                                      status: STATUS_CYCLE[topic.status],
                                    })
                                  }
                                  className="shrink-0"
                                >
                                  {topic.status === 'completed' ? (
                                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
                                  ) : topic.status === 'in_progress' ? (
                                    <Clock3 className="h-4.5 w-4.5 text-amber-400" />
                                  ) : (
                                    <Circle className="h-4.5 w-4.5 text-[var(--text-muted)] hover:text-blue-400" />
                                  )}
                                </button>

                                {isEditing ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      if (editingTitle.trim()) {
                                        updateTopic(activeSubject.id, unit.id, topic.id, {
                                          title: editingTitle.trim(),
                                        });
                                      }
                                      setEditingTopicId(null);
                                    }}
                                    className="flex-1 flex items-center gap-2"
                                  >
                                    <input
                                      autoFocus
                                      value={editingTitle}
                                      onChange={(e) => setEditingTitle(e.target.value)}
                                      className="flex-1 h-7 px-2 rounded border border-blue-500 bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none"
                                    />
                                    <button
                                      type="submit"
                                      className="text-xs font-medium text-blue-400"
                                    >
                                      Save
                                    </button>
                                  </form>
                                ) : (
                                  <span
                                    className={`text-xs sm:text-[13px] ${
                                      topic.status === 'completed'
                                        ? 'line-through text-[var(--text-muted)]'
                                        : 'text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {topic.title}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <select
                                  aria-label="Topic status"
                                  value={topic.status}
                                  onChange={(e) =>
                                    updateTopic(activeSubject.id, unit.id, topic.id, {
                                      status: e.target.value as ProgressStatus,
                                    })
                                  }
                                  className="h-7 px-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-secondary)] focus:outline-none"
                                >
                                  <option value="not_started">Not Started</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="completed">Completed</option>
                                </select>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTopicId(topic.id);
                                    setEditingTitle(topic.title);
                                  }}
                                  className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                                  title="Edit topic"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteTopic(activeSubject.id, unit.id, topic.id)}
                                  className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                                  title="Delete topic"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}

                      {/* Add topic inline */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = newTopicInputs[unit.id] || '';
                          if (!val.trim()) return;
                          addTopic(activeSubject.id, unit.id, val);
                          setNewTopicInputs((prev) => ({ ...prev, [unit.id]: '' }));
                        }}
                        className="flex items-center gap-2 pt-2"
                      >
                        <input
                          type="text"
                          value={newTopicInputs[unit.id] || ''}
                          onChange={(e) =>
                            setNewTopicInputs((prev) => ({ ...prev, [unit.id]: e.target.value }))
                          }
                          placeholder={`Add syllabus topic to Unit ${unit.number}...`}
                          className="flex-1 h-8.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 h-8.5 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-blue-600 hover:text-white border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Topic
                        </button>
                      </form>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Add Subject Modal */}
      <ModalShell
        open={addSubjectOpen}
        onClose={() => setAddSubjectOpen(false)}
        title="Add New Subject"
        subtitle="Create a new subject with 5 empty units ready for your syllabus."
      >
        <form onSubmit={handleCreateSubject} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Subject Name
            </label>
            <input
              required
              value={subjName}
              onChange={(e) => setSubjName(e.target.value)}
              placeholder="e.g., Database Management Systems"
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Subject Code
            </label>
            <input
              required
              value={subjCode}
              onChange={(e) => setSubjCode(e.target.value)}
              placeholder="e.g., S25AM406PC"
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={subjDesc}
              onChange={(e) => setSubjDesc(e.target.value)}
              placeholder="Brief overview of the course..."
              className="w-full p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddSubjectOpen(false)}
              className="px-4 h-9 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 h-9 rounded-lg bg-blue-600 text-white text-xs font-medium"
            >
              Create Subject
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
};
