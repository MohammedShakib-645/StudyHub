import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Link2, Video } from 'lucide-react';
import { useStudyHub } from '../../context/StudyHubContext';
import type { LanguageOption, YouTubeResource } from '../../types/studyhub';
import { parseYouTubeUrl } from '../../utils/youtube';
import { ModalShell } from '../ui/MotionPrimitives';

interface QuickAddResourceModalProps {
  open: boolean;
  onClose: () => void;
  editingResource?: YouTubeResource | null;
  defaultSubjectId?: string;
}

export const QuickAddResourceModal: React.FC<QuickAddResourceModalProps> = ({
  open,
  onClose,
  editingResource,
  defaultSubjectId,
}) => {
  const { db, addResource, updateResource } = useStudyHub();

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [channelName, setChannelName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [subjectId, setSubjectId] = useState(defaultSubjectId || db.subjects[0]?.id || '');
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [language, setLanguage] = useState<LanguageOption>('Hinglish');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingResource) {
      setUrl(editingResource.url);
      setTitle(editingResource.title);
      setChannelName(editingResource.channelName);
      setInstructor(editingResource.instructor);
      setSubjectId(editingResource.subjectId);
      setUnitId(editingResource.unitId || '');
      setTopicId(editingResource.topicId || '');
      setLanguage(editingResource.language);
      setNotes(editingResource.notes);
      setError('');
    } else {
      setUrl('');
      setTitle('');
      setChannelName('');
      setInstructor('');
      setSubjectId(defaultSubjectId || db.subjects[0]?.id || '');
      setUnitId('');
      setTopicId('');
      setLanguage('Hinglish');
      setNotes('');
      setError('');
    }
  }, [open, editingResource, defaultSubjectId, db.subjects]);

  const parsed = useMemo(() => (url.trim() ? parseYouTubeUrl(url) : null), [url]);
  const selectedSubject = db.subjects.find((s) => s.id === subjectId);
  const selectedUnit = selectedSubject?.units.find((u) => u.id === unitId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = parseYouTubeUrl(url);
    if (!check.isValid || !check.type) {
      setError(check.error || 'Please enter a valid YouTube playlist or video URL.');
      return;
    }
    if (!title.trim()) {
      setError('Please provide a title for this playlist or lecture.');
      return;
    }

    const payload = {
      type: check.type,
      title: title.trim(),
      url: check.canonicalUrl || url.trim(),
      playlistId: check.playlistId,
      videoId: check.videoId,
      channelName: channelName.trim() || 'YouTube Channel',
      instructor: instructor.trim() || channelName.trim() || 'Instructor',
      subjectId,
      unitId: unitId || undefined,
      topicId: topicId || undefined,
      language,
      notes: notes.trim(),
      lectures: editingResource ? editingResource.lectures : [],
    };

    if (editingResource) {
      updateResource(editingResource.id, payload);
    } else {
      addResource(payload);
    }
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingResource ? 'Edit YouTube Resource' : 'Add YouTube Playlist or Lecture'}
      subtitle="Paste any YouTube playlist or video URL. StudyHub extracts IDs automatically."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            YouTube URL (Playlist or Video)
          </label>
          <div className="relative">
            <Link2 className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError('');
              }}
              placeholder="https://www.youtube.com/playlist?list=... or https://youtu.be/..."
              className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Live URL Preview */}
          {parsed && (
            <div
              className={`mt-2 flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                parsed.isValid
                  ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-400'
                  : 'border-rose-500/25 bg-rose-500/5 text-rose-400'
              }`}
            >
              {parsed.isValid ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="font-medium capitalize">{parsed.type} detected</span>
                    <span className="ml-2 font-mono text-[11px] opacity-80">
                      {parsed.playlistId ? `list=${parsed.playlistId}` : `v=${parsed.videoId}`}
                    </span>
                  </div>
                  {parsed.thumbnailUrl && (
                    <img
                      src={parsed.thumbnailUrl}
                      alt="Video thumbnail preview"
                      className="h-8 w-14 rounded object-cover border border-white/10"
                    />
                  )}
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{parsed.error}</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Backpropagation Intuition — Lecture 42"
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Channel Name
            </label>
            <input
              type="text"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder="e.g., CampusX / Gate Smashers"
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Instructor
            </label>
            <input
              type="text"
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="e.g., Nitish Singh"
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setUnitId('');
                setTopicId('');
              }}
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            >
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageOption)}
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Unit (Optional)
            </label>
            <select
              value={unitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                setTopicId('');
              }}
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            >
              <option value="">All / Entire Subject</option>
              {selectedSubject?.units.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.number}: {u.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Topic (Optional)
            </label>
            <select
              value={topicId}
              disabled={!selectedUnit}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] disabled:opacity-50 focus:outline-none focus:border-blue-500"
            >
              <option value="">General Unit Resource</option>
              {selectedUnit?.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Syllabus alignment notes or timestamps..."
            className="w-full p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-9 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Video className="h-3.5 w-3.5" />
            {editingResource ? 'Save Changes' : 'Save to Library'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
