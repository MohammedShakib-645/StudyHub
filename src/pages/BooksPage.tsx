import React, { useState } from 'react';
import { BookOpen, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { Book } from '../types/studyhub';
import { ModalShell } from '../components/ui/MotionPrimitives';

export const BooksPage: React.FC = () => {
  const { db, addBook, deleteBook } = useStudyHub();
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [edition, setEdition] = useState('');
  const [publisher, setPublisher] = useState('');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [category, setCategory] = useState<Book['category']>('Primary Textbook');
  const [resourceUrl, setResourceUrl] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = db.books.filter(
    (b) => subjectFilter === 'all' || b.subjectId === subjectFilter
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) return;
    addBook({
      title: title.trim(),
      author: author.trim(),
      edition: edition.trim() || 'Latest',
      publisher: publisher.trim() || 'Standard',
      subjectId,
      category,
      resourceUrl: resourceUrl.trim() || undefined,
      notes: notes.trim(),
    });
    setTitle('');
    setAuthor('');
    setEdition('');
    setPublisher('');
    setResourceUrl('');
    setNotes('');
    setOpen(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            My Books
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Prescribed textbooks and reference books organized by semester subject.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
        >
          <Plus className="h-4 w-4" />
          Add Book
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubjectFilter('all')}
          className={`h-8 px-3 rounded-lg text-xs font-medium border ${
            subjectFilter === 'all'
              ? 'bg-blue-600 text-white border-blue-500'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          }`}
        >
          All Subjects ({db.books.length})
        </button>
        {db.subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSubjectFilter(s.id)}
            className={`h-8 px-3 rounded-lg text-xs font-medium border ${
              subjectFilter === s.id
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            {s.shortName}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((book) => {
          const subj = db.subjects.find((s) => s.id === book.subjectId);
          return (
            <div key={book.id} className="surface-card rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[11px] font-mono text-blue-400">
                    {subj?.shortName || 'General'}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">{book.category}</span>
                </div>

                <div className="mt-3 flex items-start gap-2.5">
                  <BookOpen className="h-4.5 w-4.5 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {book.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{book.author}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {book.edition} · {book.publisher}
                    </p>
                  </div>
                </div>

                {book.notes && (
                  <p className="mt-3 text-xs text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2.5">
                    {book.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs">
                {book.resourceUrl ? (
                  <a
                    href={book.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Official Resource
                  </a>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">Prescribed Reference</span>
                )}

                <button
                  type="button"
                  onClick={() => deleteBook(book.id)}
                  className="text-[var(--text-muted)] hover:text-rose-400"
                  title="Remove book"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ModalShell open={open} onClose={() => setOpen(false)} title="Add Textbook or Reference">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Book Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Author(s)
              </label>
              <input
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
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
                Edition
              </label>
              <input
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="e.g., 5th Edition"
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Publisher
              </label>
              <input
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="e.g., Pearson"
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Book['category'])}
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            >
              <option value="Primary Textbook">Primary Textbook</option>
              <option value="Reference Book">Reference Book</option>
              <option value="Workbook">Workbook</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Official Resource / Purchase URL (Optional)
            </label>
            <input
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Personal Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 h-9 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 h-9 rounded-lg bg-blue-600 text-white text-xs font-medium">
              Save Book
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
};
