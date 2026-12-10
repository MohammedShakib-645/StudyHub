import React, { useEffect, useState } from 'react';
import { HardDrive, RotateCcw, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { getStorageQuotaEstimate } from '../db/opfsStorage';
import { AnimatedProgressBar } from '../components/ui/MotionPrimitives';
import { formatRelativeDate } from '../utils/id';

export const StoragePage: React.FC = () => {
  const { db, files, deleteStoredFile, updateSettings } = useStudyHub();
  const [quota, setQuota] = useState({ usageBytes: 0, quotaBytes: 0 });

  useEffect(() => {
    getStorageQuotaEstimate().then(setQuota);
  }, [files.length]);

  const totalFileBytes = files.reduce((s, f) => s + f.sizeBytes, 0);
  const limitBytes = db.settings.storageLimitMb * 1024 * 1024;
  const pct = limitBytes > 0 ? Math.min(100, Math.round((totalFileBytes / limitBytes) * 100)) : 0;

  // Duplicate filename detection
  const nameCounts = files.reduce<Record<string, number>>((acc, f) => {
    acc[f.name.toLowerCase()] = (acc[f.name.toLowerCase()] || 0) + 1;
    return acc;
  }, {});
  const duplicates = files.filter((f) => nameCounts[f.name.toLowerCase()] > 1);
  const largeFiles = files.filter((f) => f.sizeBytes > 2 * 1024 * 1024);

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Storage Management</h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Browser Storage API quota, OPFS/IndexedDB file usage, and duplicate/large file cleanup.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>StudyHub Files</span>
            <HardDrive className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-2xl font-semibold tabular-nums">
            {(totalFileBytes / (1024 * 1024)).toFixed(2)} MB
          </div>
          <AnimatedProgressBar value={pct} />
          <div className="text-[11px] text-[var(--text-muted)]">
            Limit: {db.settings.storageLimitMb} MB ({files.length} files)
          </div>
        </div>

        <div className="surface-card rounded-xl p-4 space-y-2">
          <div className="text-xs text-[var(--text-muted)]">Browser Quota Available</div>
          <div className="text-2xl font-semibold tabular-nums">
            {quota.quotaBytes > 0
              ? `${((quota.quotaBytes - quota.usageBytes) / (1024 * 1024 * 1024)).toFixed(1)} GB`
              : 'Dynamic'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Used by origin: {(quota.usageBytes / (1024 * 1024)).toFixed(2)} MB
          </div>
        </div>

        <div className="surface-card rounded-xl p-4 space-y-2">
          <div className="text-xs text-[var(--text-muted)]">Custom Limit (MB)</div>
          <input
            type="number"
            min={50}
            max={10000}
            value={db.settings.storageLimitMb}
            onChange={(e) => updateSettings({ storageLimitMb: Number(e.target.value) || 500 })}
            className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono"
          />
        </div>
      </div>

      {/* Subject-wise storage */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Subject-Wise Storage</h2>
        <div className="space-y-2.5">
          {db.subjects.map((s) => {
            const subjBytes = files
              .filter((f) => f.subjectId === s.id)
              .reduce((sum, f) => sum + f.sizeBytes, 0);
            const subjPct = totalFileBytes > 0 ? Math.round((subjBytes / totalFileBytes) * 100) : 0;
            return (
              <div key={s.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>{s.name}</span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {(subjBytes / 1024).toFixed(1)} KB
                  </span>
                </div>
                <AnimatedProgressBar value={subjPct} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Cleanup Assistant */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Cleanup Assistant ({duplicates.length} duplicates · {largeFiles.length} files &gt; 2 MB)
        </h2>
        {duplicates.length === 0 && largeFiles.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No duplicate or oversized files detected.</p>
        ) : (
          <div className="space-y-2">
            {[...duplicates, ...largeFiles].map((f) => (
              <div key={f.id} className="flex items-center justify-between text-xs bg-[var(--bg-elevated)] p-2.5 rounded-lg">
                <span>
                  {f.name} ({(f.sizeBytes / 1024).toFixed(1)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => void deleteStoredFile(f.id)}
                  className="text-rose-400 hover:underline"
                >
                  Move to Bin
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const RecycleBinPage: React.FC = () => {
  const { recycleBin, restoreFromRecycleBin, permanentDeleteRecycleItem, emptyRecycleBin } =
    useStudyHub();

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Recycle Bin</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Restore deleted notes, playlists, books, bookmarks, or offline files.
          </p>
        </div>

        {recycleBin.length > 0 && (
          <button
            type="button"
            onClick={() => void emptyRecycleBin()}
            className="h-8.5 px-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium"
          >
            Empty Recycle Bin
          </button>
        )}
      </div>

      {recycleBin.length === 0 ? (
        <div className="surface-card rounded-xl py-16 text-center">
          <Trash2 className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm font-medium text-[var(--text-primary)]">Recycle Bin is empty</p>
        </div>
      ) : (
        <div className="surface-card rounded-xl divide-y divide-[var(--border-subtle)]">
          {recycleBin.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-mono uppercase text-[var(--text-muted)]">
                    {item.itemType}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {item.title}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Deleted {formatRelativeDate(item.deletedAt)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void restoreFromRecycleBin(item.id)}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-blue-600 text-white text-xs font-medium"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </button>
                <button
                  type="button"
                  onClick={() => void permanentDeleteRecycleItem(item.id)}
                  className="h-8 px-2.5 rounded-lg border border-rose-500/30 text-rose-400 text-xs"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
