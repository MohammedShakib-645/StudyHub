import React, { useMemo, useState } from 'react';
import { Download, Edit3, FileText, History, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { StudyNote } from '../types/studyhub';
import { formatDateTime } from '../utils/id';
import { ModalShell } from '../components/ui/MotionPrimitives';

const NOTE_COLORS: Record<NonNullable<StudyNote['color']>, string> = {
  default: '',
  blue: 'border-l-4 border-l-blue-500',
  violet: 'border-l-4 border-l-violet-500',
  emerald: 'border-l-4 border-l-emerald-500',
  amber: 'border-l-4 border-l-amber-500',
  rose: 'border-l-4 border-l-rose-500',
};

export const NotesPage: React.FC = () => {
  const { db, noteVersions, addNote, updateNote, deleteNote } = useStudyHub();
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StudyNote | null>(null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [historyNoteId, setHistoryNoteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [unitId, setUnitId] = useState('');
  const [color, setColor] = useState<NonNullable<StudyNote['color']>>('default');
  const [tagsText, setTagsText] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.notes.filter((n) => {
      if (subjectFilter !== 'all' && n.subjectId !== subjectFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [db.notes, search, subjectFilter]);

  const openModal = (note?: StudyNote) => {
    if (note) {
      setEditing(note);
      setTitle(note.title);
      setContent(note.content);
      setSubjectId(note.subjectId || db.subjects[0]?.id || '');
      setUnitId(note.unitId || '');
      setColor(note.color || 'default');
      setTagsText(note.tags.join(', '));
    } else {
      setEditing(null);
      setTitle('');
      setContent('');
      setSubjectId(db.subjects[0]?.id || '');
      setUnitId('');
      setColor('default');
      setTagsText('');
    }
    setOpen(true);
  };

  const handleExportTxt = (note: StudyNote) => {
    const blob = new Blob([`${note.title}\n\n${note.content}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedCount = Object.values(selectedIds).filter(Boolean).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editing) {
      updateNote(editing.id, {
        title: title.trim(),
        content: content.trim(),
        subjectId: subjectId || undefined,
        unitId: unitId || undefined,
        color,
        tags,
      });
    } else {
      addNote({
        title: title.trim(),
        content: content.trim(),
        subjectId: subjectId || undefined,
        unitId: unitId || undefined,
        color,
        tags,
      });
    }
    setOpen(false);
  };

  const selectedSubject = db.subjects.find((s) => s.id === subjectId);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            My Notes
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Topic-based and lecture-based study notes, searchable and persisted locally.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
        >
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes by title, content, or tag..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
        >
          <option value="all">All Subjects</option>
          {db.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.shortName} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-xl py-16 text-center">
          <FileText className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No study notes yet</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Create a note here or write quick notes directly while watching lectures in Learning Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((n) => {
            const subj = db.subjects.find((s) => s.id === n.subjectId);
            const unit = subj?.units.find((u) => u.id === n.unitId);
            const versions = noteVersions.filter((v) => v.noteId === n.id);
            return (
              <div
                key={n.id}
                className={`surface-card rounded-xl p-5 flex flex-col justify-between gap-3 ${
                  NOTE_COLORS[n.color || 'default']
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedIds[n.id])}
                        onChange={(e) =>
                          setSelectedIds((p) => ({ ...p, [n.id]: e.target.checked }))
                        }
                        aria-label="Select note"
                      />
                      {subj && (
                        <span className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[11px] font-mono text-blue-400">
                          {subj.shortName}
                        </span>
                      )}
                      {unit && (
                        <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                          Unit {unit.number}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatDateTime(n.updatedAt)}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">{n.title}</h3>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                    {n.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {n.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded px-1.5 py-0.5 text-[10px] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    {versions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHistoryNoteId(n.id)}
                        title="Version history"
                        className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                      >
                        <History className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleExportTxt(n)}
                      title="Export .txt"
                      className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      title="Print / Save as PDF"
                      className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openModal(n)}
                      className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNote(n.id)}
                      className="h-7 w-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalShell
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Study Note' : 'Create Study Note'}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Note Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Bias-Variance Tradeoff Summary"
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setUnitId('');
                }}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              >
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Unit (Optional)
              </label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              >
                <option value="">All Units</option>
                {selectedSubject?.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.number}: {u.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Content
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your notes, key derivations, or exam reminders..."
              className="w-full p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Tags (comma separated)
              </label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="exam, formula, unit-1"
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Color Tag
              </label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value as NonNullable<StudyNote['color']>)}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              >
                <option value="default">Default</option>
                <option value="blue">Blue</option>
                <option value="violet">Violet</option>
                <option value="emerald">Emerald</option>
                <option value="amber">Amber</option>
                <option value="rose">Rose</option>
              </select>
            </div>
          </div>
          {selectedCount > 0 && (
            <div className="text-[11px] text-[var(--text-muted)]">
              {selectedCount} note(s) selected in list.
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 h-9 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 h-9 rounded-lg bg-blue-600 text-white text-xs font-medium">
              {editing ? 'Update Note' : 'Save Note'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Version History Modal */}
      <ModalShell
        open={Boolean(historyNoteId)}
        onClose={() => setHistoryNoteId(null)}
        title="Note Version History"
      >
        <div className="space-y-3">
          {noteVersions
            .filter((v) => v.noteId === historyNoteId)
            .map((v) => (
              <div key={v.id} className="rounded-lg bg-[var(--bg-elevated)] p-3 space-y-1 text-xs">
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-primary)]">{v.title}</span>
                  <span>{formatDateTime(v.createdAt)}</span>
                </div>
                <p className="whitespace-pre-wrap text-[var(--text-secondary)]">{v.content}</p>
              </div>
            ))}
        </div>
      </ModalShell>
    </div>
  );
};
