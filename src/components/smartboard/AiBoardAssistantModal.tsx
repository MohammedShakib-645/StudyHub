import React, { useState } from 'react';
import { Copy, Sparkles } from 'lucide-react';
import { ModalShell } from '../ui/MotionPrimitives';
import { callRealAiVisionProvider } from '../../services/aiService';
import type { AiProviderType } from '../../types/studyhub';

export type AiBoardAction =
  | 'handwriting_to_text'
  | 'math_ocr_solve'
  | 'explain_board'
  | 'organize_notes'
  | 'summarize_board'
  | 'practice_questions';

const ACTION_PROMPTS: Record<AiBoardAction, { label: string; prompt: string }> = {
  handwriting_to_text: {
    label: 'Handwriting → Text',
    prompt:
      'Transcribe all handwritten words, labels, and bullet points visible on this Smart Board image into clean, well-formatted plain text. Do not invent anything not on the board.',
  },
  math_ocr_solve: {
    label: 'Math OCR & Solve',
    prompt:
      'Read any mathematical equations or expressions written on this Smart Board image (or in the board text below), transcribe them clearly, and solve them step-by-step.',
  },
  explain_board: {
    label: 'Explain Content',
    prompt:
      'Explain the concepts, diagrams, and handwritten notes shown on this Smart Board clearly for a B.Tech student.',
  },
  organize_notes: {
    label: 'Organize Sections',
    prompt:
      'Convert the handwritten notes and items on this Smart Board into cleanly organized sections with headings and bullet points.',
  },
  summarize_board: {
    label: 'Summarize Board',
    prompt:
      'Provide a concise, exam-ready summary of all content across this Smart Board.',
  },
  practice_questions: {
    label: 'Practice Questions',
    prompt:
      'Generate 5 practice questions (3 MCQs with answers + 2 short-answer questions) based directly on the content of this Smart Board.',
  },
};

function solveLocalMathFallback(input: string): string | null {
  const cleaned = input.trim().replace(/=/g, '');
  if (!cleaned) return null;
  try {
    const sanitized = cleaned
      .replace(/\^/g, '**')
      .replace(/\bsqrt\b/g, 'Math.sqrt')
      .replace(/\bsin\b/g, 'Math.sin')
      .replace(/\bcos\b/g, 'Math.cos')
      .replace(/\btan\b/g, 'Math.tan')
      .replace(/\bpi\b/gi, 'Math.PI');
    if (/[^0-9+\-*/().,\sMathsincoqrtPI]/.test(sanitized)) return null;
    const val = new Function(`return (${sanitized});`)();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return `Local Math Solver:\n${cleaned} = ${val}`;
    }
    return null;
  } catch {
    return null;
  }
}

export const AiBoardAssistantModal: React.FC<{
  open: boolean;
  onClose: () => void;
  captureBoardImage: () => string | undefined;
  boardTextContext: string;
  aiConfig: {
    provider: AiProviderType;
    apiKey: string;
    model: string;
    ollamaUrl: string;
  };
  onStampToBoard: (text: string) => void;
}> = ({
  open,
  onClose,
  captureBoardImage,
  boardTextContext,
  aiConfig,
  onStampToBoard,
}) => {
  const [action, setAction] = useState<AiBoardAction>('handwriting_to_text');
  const [customEquation, setCustomEquation] = useState('');
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [providerLabel, setProviderLabel] = useState('');
  const [error, setError] = useState('');

  const runAction = async (selected: AiBoardAction) => {
    setAction(selected);
    setLoading(true);
    setError('');
    setOutput('');

    const imageDataUrl = captureBoardImage();
    const extraEq =
      selected === 'math_ocr_solve' && customEquation.trim()
        ? `\nEquation to solve: ${customEquation.trim()}`
        : '';

    const res = await callRealAiVisionProvider({
      provider: aiConfig.provider,
      apiKey: aiConfig.apiKey,
      model: aiConfig.model,
      ollamaUrl: aiConfig.ollamaUrl,
      systemPrompt:
        'You are the StudyHub Smart Board AI Assistant. Analyze the whiteboard/blackboard image and text context accurately and concisely.',
      userPrompt: `${ACTION_PROMPTS[selected].prompt}${extraEq}\n\nBoard Text Context:\n${
        boardTextContext || '(Canvas drawing / no typed text yet)'
      }`,
      imageDataUrl,
    });

    setLoading(false);
    setProviderLabel(res.providerLabel);

    if (res.ok) {
      setOutput(res.text);
    } else {
      // Local fallback for math or text extraction when no AI key is configured
      if (selected === 'math_ocr_solve' && customEquation.trim()) {
        const local = solveLocalMathFallback(customEquation);
        if (local) {
          setOutput(local);
          setProviderLabel('Local Math Engine');
          return;
        }
      }
      if (boardTextContext.trim() && (selected === 'summarize_board' || selected === 'organize_notes')) {
        setOutput(
          `[Offline Board Extract — Configure Gemini/OpenAI/Ollama in Settings for full AI vision]\n\n${boardTextContext}`
        );
        setProviderLabel('Offline Board Extractor');
        return;
      }
      setError(res.error || 'AI request failed.');
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} title="AI Smart Board Assistant">
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {(Object.keys(ACTION_PROMPTS) as AiBoardAction[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => runAction(key)}
              disabled={loading}
              className={`h-9 px-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                action === key && (loading || output)
                  ? 'bg-blue-600 text-white'
                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{ACTION_PROMPTS[key].label}</span>
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={customEquation}
            onChange={(e) => setCustomEquation(e.target.value)}
            placeholder="Optional equation to solve (e.g., (25*4) + sqrt(81))"
            className="flex-1 h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
          />
          <button
            type="button"
            onClick={() => runAction('math_ocr_solve')}
            disabled={loading}
            className="h-9 px-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium shrink-0"
          >
            Solve
          </button>
        </div>

        {loading && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center text-xs text-[var(--text-secondary)]">
            Analyzing Smart Board canvas...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {output && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>Generated via {providerLabel}</span>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(output)}
                className="inline-flex items-center gap-1 text-blue-400 hover:underline"
              >
                <Copy className="h-3 w-3" />
                Copy
              </button>
            </div>
            <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)] font-sans">
              {output}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onStampToBoard(output.slice(0, 600));
                  onClose();
                }}
                className="h-8.5 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
              >
                Stamp onto Board
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
