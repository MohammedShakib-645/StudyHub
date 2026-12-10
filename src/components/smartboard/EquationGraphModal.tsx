import React, { useEffect, useRef, useState } from 'react';
import { ModalShell } from '../ui/MotionPrimitives';

const MATH_SYMBOLS = [
  '∑', '∫', '∏', '√', 'π', 'θ', 'α', 'β', 'γ', 'λ', 'σ', 'μ',
  'Δ', '∇', '∂', '≤', '≥', '≠', '≈', '∞', '→', '⇒', '∈', '∀', '∃', '²', '³', '÷', '×',
];

const EQUATION_PRESETS = [
  { label: 'Gradient Descent', eq: 'θ := θ - α · ∇J(θ)' },
  { label: "Bayes' Theorem", eq: 'P(A|B) = P(B|A)·P(A) / P(B)' },
  { label: 'Softmax', eq: 'σ(zᵢ) = exp(zᵢ) / ∑ⱼ exp(zⱼ)' },
  { label: 'Entropy', eq: 'H(X) = -∑ p(x) · log₂ p(x)' },
  { label: 'Master Theorem', eq: 'T(n) = a·T(n/b) + Θ(nᵈ)' },
  { label: 'Quadratic', eq: 'x = (-b ± √(b² - 4ac)) / 2a' },
  { label: "Euler's Identity", eq: 'e^(iπ) + 1 = 0' },
];

const GRAPH_PRESETS = [
  { label: 'Sine Wave', exprs: ['sin(x) * 2', 'cos(x) * 2', ''] },
  { label: 'Parabola + Line', exprs: ['0.5 * x^2 - 3', 'x + 1', ''] },
  { label: 'Gaussian Bell', exprs: ['exp(-x^2) * 4', '', ''] },
  { label: 'Damped Oscillation', exprs: ['exp(-0.2*abs(x)) * sin(3*x) * 3', '', ''] },
  { label: 'Sigmoid & ReLU', exprs: ['4 / (1 + exp(-x))', 'x > 0 ? x : 0', ''] },
  { label: 'Hyperbola', exprs: ['2 / x', '-2 / x', ''] },
];

const CURVE_COLORS = ['#3b82f6', '#10b981', '#f43f5e'];

function evaluateSafeMath(expr: string, xVal: number): number | null {
  if (!expr.trim()) return null;
  try {
    const sanitized = expr
      .replace(/\^/g, '**')
      .replace(/\bsin\b/g, 'Math.sin')
      .replace(/\bcos\b/g, 'Math.cos')
      .replace(/\btan\b/g, 'Math.tan')
      .replace(/\bsqrt\b/g, 'Math.sqrt')
      .replace(/\babs\b/g, 'Math.abs')
      .replace(/\blog\b/g, 'Math.log')
      .replace(/\bexp\b/g, 'Math.exp')
      .replace(/\bpi\b/gi, 'Math.PI');

    if (/[^0-9xX+\-*/().,?:><=\sMathsincoqrtablgexpPI]/.test(sanitized)) return null;
    const fn = new Function('x', `return (${sanitized});`);
    const y = fn(xVal);
    return typeof y === 'number' && Number.isFinite(y) ? y : null;
  } catch {
    return null;
  }
}

export function drawGraphOnCanvas(
  canvas: HTMLCanvasElement,
  exprs: string[],
  darkTheme: boolean,
  scale = 32
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = darkTheme ? '#0f172a' : '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Minor grid
  ctx.strokeStyle = darkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
  ctx.lineWidth = 1;
  for (let gx = cx % scale; gx < canvas.width; gx += scale) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, canvas.height);
    ctx.stroke();
  }
  for (let gy = cy % scale; gy < canvas.height; gy += scale) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(canvas.width, gy);
    ctx.stroke();
  }

  // Axes
  ctx.strokeStyle = darkTheme ? '#94a3b8' : '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(canvas.width, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, canvas.height);
  ctx.stroke();

  // Numeric axis ticks
  ctx.fillStyle = darkTheme ? '#64748b' : '#64748b';
  ctx.font = '10px Inter, sans-serif';
  for (let i = -8; i <= 8; i++) {
    if (i === 0) continue;
    const px = cx + i * scale;
    const py = cy - i * scale;
    if (px > 12 && px < canvas.width - 12) ctx.fillText(String(i), px - 4, cy + 12);
    if (py > 12 && py < canvas.height - 12) ctx.fillText(String(i), cx + 5, py + 3);
  }

  // Plot curves
  exprs.forEach((rawExpr, idx) => {
    const expr = rawExpr.trim();
    if (!expr) return;
    ctx.strokeStyle = CURVE_COLORS[idx % CURVE_COLORS.length];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    let prevPy: number | null = null;
    for (let px = 0; px <= canvas.width; px += 1.5) {
      const x = (px - cx) / scale;
      const y = evaluateSafeMath(expr, x);
      if (y === null || Math.abs(y) > 25) {
        started = false;
        prevPy = null;
        continue;
      }
      const py = cy - y * scale;
      if (!started || (prevPy !== null && Math.abs(py - prevPy) > canvas.height * 0.7)) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevPy = py;
    }
    ctx.stroke();
  });

  // Legend
  let legendY = 22;
  ctx.font = '600 12px Inter, sans-serif';
  exprs.forEach((rawExpr, idx) => {
    if (!rawExpr.trim()) return;
    ctx.fillStyle = CURVE_COLORS[idx % CURVE_COLORS.length];
    ctx.fillText(`f${idx + 1}(x) = ${rawExpr.trim()}`, 14, legendY);
    legendY += 18;
  });
}

export function renderGraphToDataUrl(exprs: string | string[], darkTheme: boolean, scale = 32): string {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 380;
  const list = Array.isArray(exprs) ? exprs : [exprs];
  drawGraphOnCanvas(canvas, list, darkTheme, scale);
  return canvas.toDataURL('image/png');
}

export const EquationGraphModal: React.FC<{
  open: boolean;
  mode: 'equation' | 'graph';
  darkTheme: boolean;
  onClose: () => void;
  onInsertEquation: (eq: string) => void;
  onInsertGraph: (dataUrl: string, label: string) => void;
}> = ({ open, mode, darkTheme, onClose, onInsertEquation, onInsertGraph }) => {
  const [eq, setEq] = useState('f(x) = ∑(i=1..n) xᵢ² / √n');
  const [exprs, setExprs] = useState<string[]>(['sin(x) * 2', '0.5 * x', '']);
  const [scale, setScale] = useState(32);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open && mode === 'graph' && previewCanvasRef.current) {
      drawGraphOnCanvas(previewCanvasRef.current, exprs, darkTheme, scale);
    }
  }, [open, mode, exprs, darkTheme, scale]);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={mode === 'equation' ? 'Smart Equation Builder' : 'Multi-Function Graph Plotter'}
    >
      {mode === 'equation' ? (
        <div className="space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Engineering & ML Presets
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EQUATION_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setEq(p.eq)}
                className="h-7 px-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-blue-500/15 text-[11px] font-medium"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Math & Greek Symbols
          </div>
          <div className="flex flex-wrap gap-1">
            {MATH_SYMBOLS.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setEq((prev) => prev + sym)}
                className="h-7.5 w-7.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-blue-500/15 text-xs font-mono"
              >
                {sym}
              </button>
            ))}
          </div>

          <input
            value={eq}
            onChange={(e) => setEq(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg border border-[var(--border-subtle)] text-xs">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (eq.trim()) onInsertEquation(eq.trim());
                onClose();
              }}
              className="h-9 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium"
            >
              Stamp onto Board
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {GRAPH_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setExprs(p.exprs)}
                className="h-7 px-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-blue-500/15 text-[11px] font-medium"
              >
                {p.label}
              </button>
            ))}
          </div>

          <canvas
            ref={previewCanvasRef}
            width={480}
            height={220}
            className="w-full rounded-lg border border-[var(--border-subtle)]"
          />

          <div className="space-y-2">
            {exprs.map((val, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span
                  className="text-xs font-mono font-semibold w-12 shrink-0"
                  style={{ color: CURVE_COLORS[idx] }}
                >
                  f{idx + 1}(x)=
                </span>
                <input
                  value={val}
                  onChange={(e) => {
                    const next = [...exprs];
                    next[idx] = e.target.value;
                    setExprs(next);
                  }}
                  placeholder={idx === 0 ? 'e.g. sin(x) * 2' : 'Optional second curve (e.g. x^2 - 2)'}
                  className="flex-1 h-8.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-muted)]">Grid Scale: {scale}px/unit</span>
            <input
              type="range"
              min={18}
              max={64}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="w-36 accent-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg border border-[var(--border-subtle)] text-xs">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const active = exprs.filter((s) => s.trim());
                if (active.length === 0) return;
                const url = renderGraphToDataUrl(exprs, darkTheme, scale);
                onInsertGraph(url, active.join(' , '));
                onClose();
              }}
              className="h-9 px-4 rounded-lg bg-blue-600 text-white text-xs font-medium"
            >
              Insert Graph on Board
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
