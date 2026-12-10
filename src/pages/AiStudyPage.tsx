import React, { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  HelpCircle,
  Layers,
  MessageSquareText,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { callRealAiProvider } from '../services/aiService';
import { readBinaryFile } from '../db/opfsStorage';
import { createId, todayIsoDate } from '../utils/id';

type AiTab = 'assistant' | 'pdf_chat' | 'quiz_gen' | 'flashcards' | 'summarizer';

export const AiStudyPage: React.FC<{ initialTab?: AiTab }> = ({ initialTab = 'assistant' }) => {
  const {
    db,
    files,
    flashcards,
    quizzes,
    addFlashcard,
    updateFlashcard,
    deleteFlashcard,
    saveQuiz,
    updateQuizScore,
    setActiveNav,
  } = useStudyHub();

  const [tab, setTab] = useState<AiTab>(initialTab);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; provider?: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  // PDF Chat state
  const [selectedFileId, setSelectedFileId] = useState(files[0]?.id || '');

  // Flashcard manual state
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');
  const [fcSubj, setFcSubj] = useState(db.subjects[0]?.id || '');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  // Quiz state
  const [quizTopic, setQuizTopic] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Summarizer state
  const [summaryInput, setSummaryInput] = useState('');
  const [summaryOutput, setSummaryOutput] = useState('');
  const [summaryMode, setSummaryMode] = useState<'summary' | 'mindmap' | 'timetable' | 'code'>('summary');

  // Weak topics computed from actual syllabus data
  const weakTopics = db.subjects
    .flatMap((s) =>
      s.units.flatMap((u) =>
        u.topics
          .filter((t) => t.status !== 'completed')
          .map((t) => ({ subject: s.shortName, unit: u.number, title: t.title }))
      )
    )
    .slice(0, 6);

  const runChat = async (customUserPrompt?: string, systemExtra = '') => {
    const text = (customUserPrompt ?? prompt).trim();
    if (!text) return;
    setAiError('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    if (!customUserPrompt) setPrompt('');
    setBusy(true);

    const res = await callRealAiProvider({
      provider: db.settings.aiProvider,
      apiKey: db.settings.aiApiKey,
      model: db.settings.aiModel,
      ollamaUrl: db.settings.ollamaUrl,
      systemPrompt:
        `You are StudyHub AI, a clear B.Tech Computer Science tutor. Be concise, accurate, and exam-oriented. ${systemExtra}`,
      userPrompt: text,
    });

    setBusy(false);
    if (!res.ok) {
      setAiError(res.error || 'AI provider unavailable.');
      return;
    }
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', text: res.text, provider: res.providerLabel },
    ]);
  };

  const handlePdfChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = files.find((f) => f.id === selectedFileId);
    let contextSnippet = '';
    if (file) {
      const blob = await readBinaryFile(file.id, file.storageBackend);
      if (blob && (file.mimeType.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt'))) {
        contextSnippet = (await blob.text()).slice(0, 8000);
      } else if (blob) {
        contextSnippet = `[Uploaded file: ${file.name}, ${(file.sizeBytes / 1024).toFixed(1)} KB, type ${file.mimeType}]`;
      }
    }
    await runChat(prompt, contextSnippet ? `Document context:\n${contextSnippet}` : '');
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTopic.trim()) return;
    setBusy(true);
    setAiError('');
    const res = await callRealAiProvider({
      provider: db.settings.aiProvider,
      apiKey: db.settings.aiApiKey,
      model: db.settings.aiModel,
      ollamaUrl: db.settings.ollamaUrl,
      systemPrompt:
        'Return ONLY valid JSON array of 4 MCQ objects: [{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]. No markdown fences.',
      userPrompt: `Create 4 B.Tech exam MCQs on: ${quizTopic}`,
    });
    setBusy(false);
    if (!res.ok) {
      setAiError(res.error || 'AI provider unavailable.');
      return;
    }
    try {
      const clean = res.text.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(clean);
      if (Array.isArray(parsed) && parsed.length > 0) {
        await saveQuiz({
          title: quizTopic.trim(),
          subjectId: fcSubj,
          questions: parsed.map((q) => ({
            id: createId('q'),
            question: String(q.question || ''),
            options: Array.isArray(q.options) ? q.options.map(String) : ['A', 'B', 'C', 'D'],
            correctIndex: Number(q.correctIndex || 0),
            explanation: String(q.explanation || ''),
          })),
        });
        setQuizTopic('');
      }
    } catch {
      setAiError('AI response could not be parsed as quiz JSON. Try again.');
    }
  };

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summaryInput.trim()) return;
    setBusy(true);
    setAiError('');
    const modeMap = {
      summary: 'Summarize clearly into bullet points with key definitions and exam formulas.',
      mindmap: 'Create a structured text/ASCII mind map of concepts and subtopics.',
      timetable: 'Create a practical study timetable based on these topics and hours.',
      code: 'Explain this code step by step with time/space complexity.',
    };
    const res = await callRealAiProvider({
      provider: db.settings.aiProvider,
      apiKey: db.settings.aiApiKey,
      model: db.settings.aiModel,
      ollamaUrl: db.settings.ollamaUrl,
      systemPrompt: modeMap[summaryMode],
      userPrompt: summaryInput,
    });
    setBusy(false);
    if (!res.ok) {
      setAiError(res.error || 'AI provider unavailable.');
      return;
    }
    setSummaryOutput(res.text);
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">AI Study Studio</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Powered by your configured provider ({db.settings.aiProvider.toUpperCase()}). Zero fake responses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveNav('settings')}
          className="h-8.5 px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)]"
        >
          Configure AI Provider
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'assistant' as const, label: 'AI Assistant', icon: Bot },
          { id: 'pdf_chat' as const, label: 'PDF Chat', icon: MessageSquareText },
          { id: 'quiz_gen' as const, label: 'Quiz Generator', icon: HelpCircle },
          { id: 'flashcards' as const, label: `Flashcards (${flashcards.length})`, icon: Layers },
          { id: 'summarizer' as const, label: 'Summarizer & Mind Map', icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setAiError('');
              }}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {aiError && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <div>{aiError}</div>
            <button
              type="button"
              onClick={() => setActiveNav('settings')}
              className="underline font-semibold mt-1"
            >
              Open Settings → AI Provider
            </button>
          </div>
        </div>
      )}

      {/* TAB 1 & 2: AI Assistant & PDF Chat */}
      {(tab === 'assistant' || tab === 'pdf_chat') && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4">
          <div className="surface-card rounded-xl flex flex-col h-[65vh]">
            {tab === 'pdf_chat' && (
              <div className="p-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
                <span className="text-xs text-[var(--text-muted)] shrink-0">Document:</span>
                <select
                  value={selectedFileId}
                  onChange={(e) => setSelectedFileId(e.target.value)}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
                >
                  {files.length === 0 ? (
                    <option value="">No uploaded files yet (upload in Documents & PDF)</option>
                  ) : (
                    files.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-[var(--text-muted)]">
                  Ask a doubt, request a topic explanation, or paste code to analyze.
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3 text-xs whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white ml-auto max-w-[85%]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] mr-auto max-w-[90%]'
                    }`}
                  >
                    {m.provider && (
                      <div className="text-[10px] text-blue-400 font-mono mb-1">
                        Generated by {m.provider}
                      </div>
                    )}
                    {m.text}
                  </div>
                ))
              )}
              {busy && <div className="text-xs text-[var(--text-muted)]">Thinking...</div>}
            </div>

            <form
              onSubmit={
                tab === 'pdf_chat'
                  ? handlePdfChat
                  : (e) => {
                      e.preventDefault();
                      void runChat();
                    }
              }
              className="p-3 border-t border-[var(--border-subtle)] flex gap-2"
            >
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  tab === 'pdf_chat'
                    ? 'Ask a question about the selected document...'
                    : 'Ask a doubt, formula, or code explanation...'
                }
                className="flex-1 h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>

          {/* Weak-Topic Detector */}
          <div className="surface-card rounded-xl p-4 space-y-3 h-fit">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Pending Syllabus Topics
            </h3>
            <div className="space-y-1.5">
              {weakTopics.map((wt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    void runChat(`Explain "${wt.title}" (${wt.subject} Unit ${wt.unit}) in simple beginner-friendly terms with an exam example.`)
                  }
                  className="w-full text-left p-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-blue-500/10 text-xs transition-colors"
                >
                  <span className="font-mono text-[10px] text-blue-400 mr-1.5">{wt.subject}</span>
                  <span className="text-[var(--text-primary)]">{wt.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Quiz Generator */}
      {tab === 'quiz_gen' && (
        <div className="space-y-5">
          <form onSubmit={handleGenerateQuiz} className="surface-card rounded-xl p-4 flex flex-wrap gap-2.5">
            <input
              required
              value={quizTopic}
              onChange={(e) => setQuizTopic(e.target.value)}
              placeholder="Enter topic for AI MCQ quiz (e.g., TCP Congestion Control)..."
              className="flex-1 min-w-[220px] h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-9.5 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {busy ? 'Generating...' : 'Generate 4 MCQs'}
            </button>
          </form>

          {quizzes.map((qz) => (
            <div key={qz.id} className="surface-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{qz.title}</h3>
                {qz.lastScore !== undefined && (
                  <span className="text-xs font-mono text-emerald-400">
                    Last Score: {qz.lastScore}/{qz.questions.length}
                  </span>
                )}
              </div>
              {qz.questions.map((q, qi) => (
                <div key={q.id} className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="text-xs font-medium">
                    {qi + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => {
                      const picked = quizAnswers[q.id];
                      const isCorrect = picked !== undefined && oi === q.correctIndex;
                      const isWrong = picked === oi && oi !== q.correctIndex;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: oi }))}
                          className={`text-left p-2.5 rounded-lg border text-xs ${
                            isCorrect
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
                              : isWrong
                              ? 'border-rose-500 bg-rose-500/10 text-rose-300'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const score = qz.questions.filter((q) => quizAnswers[q.id] === q.correctIndex).length;
                  void updateQuizScore(qz.id, score);
                }}
                className="h-8 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium"
              >
                Save Score
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: Flashcards */}
      {tab === 'flashcards' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!fcFront.trim() || !fcBack.trim()) return;
              await addFlashcard({
                subjectId: fcSubj,
                front: fcFront.trim(),
                back: fcBack.trim(),
                mastery: 'new',
                nextReviewAt: todayIsoDate(),
              });
              setFcFront('');
              setFcBack('');
            }}
            className="surface-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
          >
            <input
              required
              value={fcFront}
              onChange={(e) => setFcFront(e.target.value)}
              placeholder="Front (Question / Concept)"
              className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <input
              required
              value={fcBack}
              onChange={(e) => setFcBack(e.target.value)}
              placeholder="Back (Answer / Formula)"
              className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <select
              value={fcSubj}
              onChange={(e) => setFcSubj(e.target.value)}
              className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            >
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 h-9.5 rounded-lg bg-blue-600 text-white text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Flashcard
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {flashcards.map((fc) => {
              const flipped = flippedIds[fc.id];
              return (
                <div key={fc.id} className="surface-card rounded-xl p-4 flex flex-col justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setFlippedIds((p) => ({ ...p, [fc.id]: !flipped }))}
                    className="text-left min-h-[90px] flex flex-col justify-center"
                  >
                    <div className="text-[10px] font-mono uppercase text-blue-400 mb-1">
                      {flipped ? 'Answer (Click to flip)' : 'Question (Click to flip)'}
                    </div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {flipped ? fc.back : fc.front}
                    </div>
                  </button>
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        void updateFlashcard({
                          ...fc,
                          mastery: fc.mastery === 'mastered' ? 'learning' : 'mastered',
                        })
                      }
                      className={`inline-flex items-center gap-1 ${
                        fc.mastery === 'mastered' ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {fc.mastery}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteFlashcard(fc.id)}
                      className="text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: Summarizer, Mind Map, Code Explainer & Timetable */}
      {tab === 'summarizer' && (
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'summary' as const, label: 'Chapter / Note Summarizer' },
              { id: 'mindmap' as const, label: 'Mind Map Generator' },
              { id: 'code' as const, label: 'Code Explainer' },
              { id: 'timetable' as const, label: 'Timetable Generator' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSummaryMode(m.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium ${
                  summaryMode === m.id
                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSummarize} className="space-y-3">
            <textarea
              required
              rows={5}
              value={summaryInput}
              onChange={(e) => setSummaryInput(e.target.value)}
              placeholder="Paste lecture transcript, notes, code snippet, or topics to organize..."
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-9 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium disabled:opacity-50"
            >
              {busy ? 'Generating...' : 'Run AI Tool'}
            </button>
          </form>

          {summaryOutput && (
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 text-xs whitespace-pre-wrap border border-[var(--border-subtle)]">
              <div className="text-[10px] font-mono text-blue-400 mb-2">AI-Generated Output</div>
              {summaryOutput}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
