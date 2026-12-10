import React, { useRef, useState } from 'react';
import { Bot, Cloud, Download, Key, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import type { AiProviderType, CustomThemeAccent } from '../types/studyhub';

export const SettingsPage: React.FC = () => {
  const { db, updateSettings, toggleTheme, exportBackup, importBackup, resetToDefaults } =
    useStudyHub();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyhub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ ok: true, text: 'Exported StudyHub JSON backup.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = importBackup(text, importMode);
    setStatusMsg({ ok: result.ok, text: result.message });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Customize your workspace, theme, optional YouTube Data API key, and local backups.
        </p>
      </div>

      {/* Profile & Appearance */}
      <div className="surface-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Profile & Appearance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Student Name
            </label>
            <input
              value={db.settings.studentName}
              onChange={(e) => updateSettings({ studentName: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Current Semester
            </label>
            <input
              value={db.settings.semester}
              onChange={(e) => updateSettings({ semester: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
          <div>
            <div className="text-xs font-medium text-[var(--text-primary)]">Color Theme</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Switch between deep graphite dark mode and clean light mode.
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 h-8.5 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)]"
          >
            {db.settings.theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                Light Mode
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-blue-500" />
                Dark Mode
              </>
            )}
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <div>
            <div className="text-xs font-medium text-[var(--text-primary)]">Accent Theme</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Personalize your StudyHub highlight color.
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {(['blue', 'violet', 'emerald', 'amber', 'rose'] as CustomThemeAccent[]).map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => updateSettings({ accentTheme: acc })}
                className={`h-7 px-2.5 rounded-full text-xs capitalize border ${
                  db.settings.accentTheme === acc
                    ? 'border-blue-500 bg-blue-500/15 text-blue-400 font-medium'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {acc}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AI Study Provider Configuration */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-blue-400" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            AI Study Provider (BYOK / Local Ollama)
          </h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Keys are stored strictly in your browser IndexedDB and never bundled in code.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Provider
            </label>
            <select
              value={db.settings.aiProvider}
              onChange={(e) => updateSettings({ aiProvider: e.target.value as AiProviderType })}
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            >
              <option value="gemini">Google Gemini API</option>
              <option value="openai">OpenAI API</option>
              <option value="ollama">Local Ollama (Free / Offline)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Model Name
            </label>
            <input
              value={db.settings.aiModel}
              onChange={(e) => updateSettings({ aiModel: e.target.value })}
              placeholder="gemini-2.5-flash / gpt-4o-mini / llama3.2"
              className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
            />
          </div>
          {db.settings.aiProvider === 'ollama' ? (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Ollama Endpoint URL
              </label>
              <input
                value={db.settings.ollamaUrl}
                onChange={(e) => updateSettings({ ollamaUrl: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
              />
            </div>
          ) : (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                API Key
              </label>
              <input
                type="password"
                value={db.settings.aiApiKey}
                onChange={(e) => updateSettings({ aiApiKey: e.target.value })}
                placeholder="Paste your Gemini or OpenAI key..."
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
              />
            </div>
          )}
        </div>
      </div>

      {/* Cloud Sync Endpoint (Optional) */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Cloud Backup & Cross-Device Sync (Optional)
          </h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Optionally connect a custom JSON sync webhook/endpoint (e.g., Supabase Edge Function) or use JSON Export/Import below.
        </p>
        <input
          value={db.settings.cloudSyncEndpoint}
          onChange={(e) => updateSettings({ cloudSyncEndpoint: e.target.value })}
          placeholder="https://your-sync-endpoint.example.com/studyhub (optional)"
          className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
        />
      </div>

      {/* Optional YouTube API Key */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Key className="h-4 w-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Optional YouTube Data API v3 Key
          </h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          StudyHub embeds all playlists and videos for free without an API key using the official
          YouTube IFrame Player API. If you want to one-click import all individual lecture titles
          into your right-hand playlist sidebar, you can optionally paste a free Google Cloud
          YouTube Data API v3 key here (stored only in your browser).
        </p>
        <input
          type="password"
          value={db.settings.youtubeApiKey}
          onChange={(e) => updateSettings({ youtubeApiKey: e.target.value })}
          placeholder="AIzaSy... (optional)"
          className="w-full h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono text-[var(--text-primary)]"
        />
      </div>

      {/* Backup & Restore */}
      <div className="surface-card rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Data Storage, Export & Restore
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          All subjects, syllabi, playlists, notes, bookmarks, and progress are persisted locally in
          IndexedDB. Export a JSON backup anytime to move across devices or keep a safe copy.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON Backup
          </button>

          <select
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          >
            <option value="merge">Merge (Skip Duplicates)</option>
            <option value="replace">Full Restore (Replace All)</option>
          </select>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON Backup
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              statusMsg.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <div className="text-xs text-[var(--text-muted)]">
            Resetting restores the 4 default subjects, syllabi, and playlists.
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-rose-500/30 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Workspace
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-8 px-2.5 rounded text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToDefaults();
                  setConfirmReset(false);
                  setStatusMsg({ ok: true, text: 'Workspace reset to initial seed data.' });
                }}
                className="h-8 px-3 rounded-lg bg-rose-600 text-white text-xs font-medium"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
