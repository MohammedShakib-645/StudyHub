import React, { useEffect, useState } from 'react';
import { Download, Eye, FileText, FolderPlus, Trash2, Upload, X } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { readBinaryFile } from '../db/opfsStorage';
import type { StoredFile } from '../types/studyhub';
import { formatRelativeDate } from '../utils/id';

export const DocumentsPage: React.FC = () => {
  const {
    db,
    files,
    folders,
    uploadLocalFile,
    deleteStoredFile,
    createFolder,
    deleteFolder,
  } = useStudyHub();

  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [folderName, setFolderName] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const [viewingFile, setViewingFile] = useState<StoredFile | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerText, setViewerText] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    };
  }, [viewerUrl]);

  const handleOpenFile = async (file: StoredFile) => {
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    setViewerUrl(null);
    setViewerText(null);
    setViewingFile(file);

    const blob = await readBinaryFile(file.id, file.storageBackend);
    if (!blob) return;

    if (file.mimeType.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      setViewerText(await blob.text());
    } else {
      setViewerUrl(URL.createObjectURL(blob));
    }
  };

  const handleFilesDrop = async (fileList: FileList | null) => {
    if (!fileList) return;
    for (const f of Array.from(fileList)) {
      await uploadLocalFile(
        f,
        subjectId || undefined,
        selectedFolderId !== 'all' ? selectedFolderId : undefined
      );
    }
  };

  const handleDownloadToDevice = async (file: StoredFile) => {
    const blob = await readBinaryFile(file.id, file.storageBackend);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleFiles = files.filter(
    (f) => selectedFolderId === 'all' || f.folderId === selectedFolderId
  );

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Documents & Offline PDF Reader
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Upload PDFs, notes, and slides into OPFS/IndexedDB for instant offline reading.
          </p>
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFilesDrop(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          dragOver
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
        }`}
      >
        <Upload className="h-8 w-8 text-blue-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Drag & drop PDFs, images, or text notes here
        </p>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Stored locally in Origin Private File System (OPFS) / IndexedDB — zero server upload.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          >
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName} — {s.name}
              </option>
            ))}
          </select>

          <label className="cursor-pointer inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium">
            <Upload className="h-3.5 w-3.5" />
            Choose Files
            <input
              type="file"
              multiple
              accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.mp4,.webm,.mov"
              onChange={(e) => void handleFilesDrop(e.target.files)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Folders Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFolderId('all')}
            className={`h-8 px-3 rounded-lg text-xs font-medium ${
              selectedFolderId === 'all'
                ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            All Files ({files.length})
          </button>
          {folders.map((fld) => (
            <div key={fld.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedFolderId(fld.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium ${
                  selectedFolderId === fld.id
                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {fld.name}
              </button>
              <button
                type="button"
                onClick={() => void deleteFolder(fld.id)}
                className="text-[var(--text-muted)] hover:text-rose-400"
                title="Delete folder"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!folderName.trim()) return;
            await createFolder(folderName.trim(), subjectId);
            setFolderName('');
          }}
          className="flex items-center gap-1.5"
        >
          <input
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="New folder..."
            className="h-8 w-36 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Folder
          </button>
        </form>
      </div>

      {/* File Grid */}
      {visibleFiles.length === 0 ? (
        <div className="surface-card rounded-xl py-14 text-center">
          <FileText className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No offline documents yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleFiles.map((f) => {
            const subj = db.subjects.find((s) => s.id === f.subjectId);
            return (
              <div key={f.id} className="surface-card rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-mono text-blue-400">
                      {subj?.shortName || 'General'} · {f.storageBackend.toUpperCase()}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {(f.sizeBytes / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)] truncate">
                    {f.name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Added {formatRelativeDate(f.createdAt)}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleOpenFile(f)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {f.mimeType.startsWith('video/') ? 'Play Offline' : 'Read Offline'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadToDevice(f)}
                      title="Save file to device"
                      className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteStoredFile(f.id)}
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400"
                    title="Move to Recycle Bin"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Offline Reader Modal */}
      {viewingFile && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col p-3 sm:p-5">
          <div className="flex items-center justify-between bg-[var(--bg-surface)] px-4 py-3 rounded-t-xl border-b border-[var(--border-subtle)]">
            <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {viewingFile.name} (Offline Reader)
            </div>
            <button
              type="button"
              onClick={() => setViewingFile(null)}
              className="h-8 px-3 rounded-lg bg-[var(--bg-elevated)] text-xs font-medium"
            >
              Close
            </button>
          </div>
          <div className="flex-1 bg-[var(--bg-canvas)] rounded-b-xl overflow-auto p-4">
            {viewerText !== null ? (
              <pre className="whitespace-pre-wrap text-xs sm:text-sm font-mono text-[var(--text-primary)]">
                {viewerText}
              </pre>
            ) : viewerUrl && viewingFile.mimeType.startsWith('video/') ? (
              <video src={viewerUrl} controls autoPlay className="w-full max-h-[75vh] rounded-xl bg-black mx-auto" />
            ) : viewerUrl && viewingFile.mimeType.startsWith('image/') ? (
              <img src={viewerUrl} alt={viewingFile.name} className="max-w-full mx-auto rounded-lg" />
            ) : viewerUrl ? (
              <iframe src={viewerUrl} title={viewingFile.name} className="w-full h-full min-h-[75vh] border-0 rounded" />
            ) : (
              <p className="text-xs text-[var(--text-muted)] text-center py-10">Loading file...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
