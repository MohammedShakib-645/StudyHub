import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  HardDrive,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { DownloadItem } from '../types/studyhub';
import { AnimatedProgressBar } from '../components/ui/MotionPrimitives';
import { formatRelativeDate } from '../utils/id';
import { getStorageQuotaEstimate, readBinaryFile } from '../db/opfsStorage';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const DownloadsPage: React.FC = () => {
  const {
    db,
    files,
    downloads,
    startDownload,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    deleteDownloadedFile,
    clearCompletedDownloads,
    uploadLocalFile,
    pushNotification,
  } = useStudyHub();

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<DownloadItem['category']>('PDF');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [unitId, setUnitId] = useState('');

  const [filterCat, setFilterCat] = useState('all');
  const [filterSubjectId, setFilterSubjectId] = useState('all');
  const [filterUnitId, setFilterUnitId] = useState('all');

  const [quota, setQuota] = useState<{ usageBytes: number; quotaBytes: number }>({
    usageBytes: 0,
    quotaBytes: 0,
  });

  const [viewerItem, setViewerItem] = useState<DownloadItem | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerMime, setViewerMime] = useState<string>('application/pdf');
  const [viewerText, setViewerText] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getStorageQuotaEstimate().then(setQuota);
  }, [downloads.length, files.length]);

  useEffect(() => {
    return () => {
      if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    };
  }, [viewerUrl]);

  const selectedSubject = useMemo(
    () => db.subjects.find((s) => s.id === subjectId),
    [db.subjects, subjectId]
  );

  const filterSubject = useMemo(
    () => db.subjects.find((s) => s.id === filterSubjectId),
    [db.subjects, filterSubjectId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    await startDownload({
      title: title.trim(),
      url: url.trim(),
      category,
      subjectId: subjectId || undefined,
      unitId: unitId || undefined,
    });
    setTitle('');
    setUrl('');
  };

  const handleLocalUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    for (const file of Array.from(fileList)) {
      const stored = await uploadLocalFile(file, subjectId || undefined);
      const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
      const inferredCategory: DownloadItem['category'] = isVideo
        ? 'Video (MP4/WebM)'
        : file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf')
        ? 'PDF'
        : 'Study Material';
      // Also open directly in the offline viewer if it's a single uploaded file
      if (fileList.length === 1) {
        pushNotification('Offline File Ready', `${stored.name} (${inferredCategory}) saved locally.`, 'success');
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openOfflineItem = async (d: DownloadItem) => {
    if (!d.fileId) return;
    const stored = files.find((f) => f.id === d.fileId);
    if (!stored) {
      pushNotification('File Missing', 'Offline file record could not be located.', 'warning');
      return;
    }
    const blob = await readBinaryFile(stored.id, stored.storageBackend);
    if (!blob) {
      pushNotification('Unavailable Offline', 'Binary data could not be read from local storage.', 'warning');
      return;
    }
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    setViewerItem(d);
    setViewerMime(stored.mimeType);
    if (stored.mimeType.startsWith('text/')) {
      setViewerText(await blob.text());
      setViewerUrl(null);
    } else {
      setViewerText(null);
      setViewerUrl(URL.createObjectURL(blob));
    }
  };

  const saveToDevice = async (d: DownloadItem) => {
    if (!d.fileId) return;
    const stored = files.find((f) => f.id === d.fileId);
    if (!stored) return;
    const blob = await readBinaryFile(stored.id, stored.storageBackend);
    if (!blob) return;
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = stored.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const visible = useMemo(() => {
    return downloads.filter((d) => {
      if (filterCat !== 'all' && d.category !== filterCat) return false;
      if (filterSubjectId !== 'all' && d.subjectId !== filterSubjectId) return false;
      if (filterUnitId !== 'all' && d.unitId !== filterUnitId) return false;
      return true;
    });
  }, [downloads, filterCat, filterSubjectId, filterUnitId]);

  const totalDownloadedBytes = useMemo(
    () => downloads.reduce((sum, d) => sum + (d.sizeBytes || d.bytesDownloaded || 0), 0),
    [downloads]
  );

  const localVideos = useMemo(
    () => files.filter((f) => f.mimeType.startsWith('video/')),
    [files]
  );

  const quotaPct =
    quota.quotaBytes > 0 ? Math.min(100, Math.round((quota.usageBytes / quota.quotaBytes) * 100)) : 0;

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Offline Download Manager</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Download permitted MP4/WebM lectures, PDFs, PPTs, and study notes into persistent offline storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.txt,.md,.ppt,.pptx,.mp4,.webm,.mov,video/*,application/pdf"
            className="hidden"
            onChange={(e) => handleLocalUpload(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            <Upload className="h-3.5 w-3.5" />
            Save Local Video / PDF
          </button>
          <button
            type="button"
            onClick={clearCompletedDownloads}
            className="h-8.5 px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)]"
          >
            Clear Completed
          </button>
        </div>
      </div>

      {/* Storage Usage Bar */}
      <div className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
            <HardDrive className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              Offline Storage: {formatBytes(totalDownloadedBytes)} in downloads · {files.length} total offline files
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Browser storage used: {formatBytes(quota.usageBytes)}
              {quota.quotaBytes > 0 ? ` / ${formatBytes(quota.quotaBytes)} (${quotaPct}%)` : ''}
            </div>
          </div>
        </div>
        <div className="w-full sm:w-56">
          <AnimatedProgressBar value={quotaPct} />
        </div>
      </div>

      {/* Queue Permitted Resource Download */}
      <form onSubmit={handleSubmit} className="surface-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Download Permitted Study Material or Direct Video (MP4 / WebM)
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            YouTube streams remain in Learning Studio per YouTube Terms
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g., OS Lecture 1)"
            className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          />
          <input
            required
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://... (direct MP4, WebM, PDF, or study file)"
            className="lg:col-span-2 h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as DownloadItem['category'])}
            className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          >
            <option value="PDF">PDF</option>
            <option value="Video (MP4/WebM)">Video (MP4 / WebM)</option>
            <option value="PPT">PPT</option>
            <option value="Notes">Notes</option>
            <option value="Study Material">Study Material</option>
            <option value="Media">Authorized Media</option>
          </select>
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setUnitId('');
            }}
            className="h-9.5 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          >
            <option value="">General</option>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="flex-1 min-w-0 h-9.5 px-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
            >
              <option value="">All Units</option>
              {(selectedSubject?.units || []).map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.number}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 h-9.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Fetch
            </button>
          </div>
        </div>
      </form>

      {/* Filters: Category + Subject + Unit */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'Video (MP4/WebM)', 'PDF', 'PPT', 'Notes', 'Study Material', 'Media'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`h-8 px-3 rounded-lg text-xs font-medium ${
                filterCat === cat
                  ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {cat === 'all' ? `All (${downloads.length})` : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterSubjectId}
            onChange={(e) => {
              setFilterSubjectId(e.target.value);
              setFilterUnitId('all');
            }}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Subjects</option>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>

          {filterSubjectId !== 'all' && (
            <select
              value={filterUnitId}
              onChange={(e) => setFilterUnitId(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
            >
              <option value="all">All Units</option>
              {(filterSubject?.units || []).map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.number}: {u.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Download Queue & History */}
      {visible.length === 0 ? (
        <div className="surface-card rounded-xl py-14 text-center">
          <Download className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No downloads matching filter</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Queue a direct MP4/WebM/PDF link above, or click “Save Local Video / PDF” to store files offline.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((d) => {
            const subj = db.subjects.find((s) => s.id === d.subjectId);
            const unit = subj?.units.find((u) => u.id === d.unitId);
            const isVideo =
              d.category === 'Video (MP4/WebM)' || d.mimeType?.startsWith('video/');

            return (
              <div key={d.id} className="surface-card rounded-xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-mono text-blue-400">
                        {d.category}
                      </span>
                      {subj && (
                        <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          {subj.shortName}
                          {unit ? ` · Unit ${unit.number}` : ''}
                        </span>
                      )}
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {d.title}
                      </h3>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                      Status: <span className="capitalize font-medium">{d.status}</span> ·{' '}
                      {formatRelativeDate(d.updatedAt)}
                      {d.sizeBytes
                        ? ` · ${formatBytes(d.sizeBytes)}`
                        : d.bytesDownloaded
                        ? ` · ${formatBytes(d.bytesDownloaded)} received`
                        : ''}
                    </p>
                    {d.error && <p className="text-[11px] text-rose-400 mt-1">{d.error}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {d.status === 'downloading' && (
                      <>
                        <button
                          type="button"
                          onClick={() => pauseDownload(d.id)}
                          className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] text-xs flex items-center gap-1 hover:bg-[var(--bg-elevated)]"
                        >
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelDownload(d.id)}
                          className="h-8 px-2.5 rounded-lg border border-rose-500/30 text-rose-400 text-xs flex items-center gap-1 hover:bg-rose-500/10"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </>
                    )}

                    {(d.status === 'paused' || d.status === 'failed' || d.status === 'cancelled') && (
                      <button
                        type="button"
                        onClick={() => resumeDownload(d.id)}
                        className="h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs flex items-center gap-1"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {d.status === 'paused' ? 'Resume' : 'Retry'}
                      </button>
                    )}

                    {d.status === 'completed' && d.fileId && (
                      <>
                        <button
                          type="button"
                          onClick={() => openOfflineItem(d)}
                          className="h-8 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-medium flex items-center gap-1"
                        >
                          {isVideo ? <Film className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          {isVideo ? 'Play Offline' : 'Open Offline'}
                        </button>
                        <button
                          type="button"
                          onClick={() => saveToDevice(d)}
                          className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-xs flex items-center gap-1 text-[var(--text-secondary)]"
                          title="Save a copy to your device"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteDownloadedFile(d.id)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10"
                      title="Delete download and offline file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <AnimatedProgressBar value={d.progress} />
                  </div>
                  <span className="text-[11px] font-mono text-[var(--text-muted)] w-10 text-right">
                    {d.progress}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Local Offline Videos Quick Section */}
      {localVideos.length > 0 && (
        <div className="surface-card rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Local Offline Lecture Videos ({localVideos.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {localVideos.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">{v.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{formatBytes(v.sizeBytes)}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const blob = await readBinaryFile(v.id, v.storageBackend);
                    if (!blob) return;
                    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
                    setViewerItem({
                      id: v.id,
                      title: v.name,
                      url: '',
                      category: 'Video (MP4/WebM)',
                      status: 'completed',
                      progress: 100,
                      fileId: v.id,
                      mimeType: v.mimeType,
                      createdAt: v.createdAt,
                      updatedAt: v.createdAt,
                    });
                    setViewerMime(v.mimeType);
                    setViewerText(null);
                    setViewerUrl(URL.createObjectURL(blob));
                  }}
                  className="h-7 px-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium shrink-0"
                >
                  Play
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Offline Media Player & Document Viewer Modal */}
      {viewerItem && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl w-full max-w-4xl h-[82vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {viewerItem.title}
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">Offline Playback / Reader</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewerItem(null);
                  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
                  setViewerUrl(null);
                  setViewerText(null);
                }}
                className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-black/20 flex items-center justify-center">
              {viewerText !== null ? (
                <pre className="w-full h-full p-5 text-xs text-[var(--text-primary)] whitespace-pre-wrap font-mono overflow-auto">
                  {viewerText}
                </pre>
              ) : viewerUrl && viewerMime.startsWith('video/') ? (
                <video src={viewerUrl} controls autoPlay className="w-full h-full bg-black object-contain" />
              ) : viewerUrl ? (
                <iframe title={viewerItem.title} src={viewerUrl} className="w-full h-full border-0" />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
