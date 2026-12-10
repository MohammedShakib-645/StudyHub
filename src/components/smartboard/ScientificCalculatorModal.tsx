import React, { useState } from 'react';
import { ModalShell } from '../ui/MotionPrimitives';

function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function evaluateScientific(raw: string, degMode: boolean): string {
  try {
    const trigScale = degMode ? '*(Math.PI/180)' : '';
    let expr = raw
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/π/g, 'Math.PI')
      .replace(/\be\b/g, 'Math.E')
      .replace(/\^/g, '**')
      .replace(/√\(([^)]+)\)/g, 'Math.sqrt($1)')
      .replace(/√([0-9.]+)/g, 'Math.sqrt($1)')
      .replace(/(\d+)!/g, (_, n) => String(factorial(Number(n))));

    if (degMode) {
      expr = expr
        .replace(/\bsin\(([^)]+)\)/g, `Math.sin(($1)${trigScale})`)
        .replace(/\bcos\(([^)]+)\)/g, `Math.cos(($1)${trigScale})`)
        .replace(/\btan\(([^)]+)\)/g, `Math.tan(($1)${trigScale})`);
    } else {
      expr = expr
        .replace(/\bsin\(/g, 'Math.sin(')
        .replace(/\bcos\(/g, 'Math.cos(')
        .replace(/\btan\(/g, 'Math.tan(');
    }

    expr = expr
      .replace(/\blog\(/g, 'Math.log10(')
      .replace(/\bln\(/g, 'Math.log(')
      .replace(/\babs\(/g, 'Math.abs(');

    if (/[^0-9+\-*/().,%\sMathPIEsincoqrtablg10]/.test(expr)) {
      return 'Syntax Error';
    }
    const fn = new Function(`return (${expr});`);
    const val = fn();
    if (typeof val !== 'number' || !Number.isFinite(val)) return 'Math Error';
    return Number(val.toPrecision(10)).toString();
  } catch {
    return 'Syntax Error';
  }
}

export const ScientificCalculatorModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onStampResult: (text: string) => void;
}> = ({ open, onClose, onStampResult }) => {
  const [expr, setExpr] = useState('sin(30) + sqrt(144)');
  const [result, setResult] = useState('12.5');
  const [degMode, setDegMode] = useState(true);
  const [history, setHistory] = useState<string[]>([]);

  const handleEval = () => {
    const res = evaluateScientific(expr.replace(/sqrt\(/g, '√('), degMode);
    setResult(res);
    if (res !== 'Syntax Error' && res !== 'Math Error') {
      setHistory((prev) => [`${expr} = ${res}`, ...prev.slice(0, 5)]);
    }
  };

  const append = (token: string) => setExpr((p) => p + token);

  const buttons = [
    ['sin(', 'cos(', 'tan(', '√(', 'AC'],
    ['log(', 'ln(', '(', ')', 'DEL'],
    ['7', '8', '9', '÷', '^'],
    ['4', '5', '6', '×', 'π'],
    ['1', '2', '3', '-', 'e'],
    ['0', '.', '!', '+', '='],
  ];

  return (
    <ModalShell open={open} onClose={onClose} title="Scientific Calculator">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => setDegMode((d) => !d)}
            className="px-2.5 py-1 rounded-md bg-blue-600/20 text-blue-400 font-semibold"
          >
            Mode: {degMode ? 'DEG' : 'RAD'}
          </button>
          <span className="text-[var(--text-muted)]">Click = to compute</span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
          <input
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEval();
            }}
            className="w-full bg-transparent text-sm font-mono text-[var(--text-primary)] focus:outline-none"
          />
          <div className="text-right text-xl font-bold font-mono text-blue-400 truncate">
            {result}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {buttons.flat().map((btn) => (
            <button
              key={btn}
              type="button"
              onClick={() => {
                if (btn === 'AC') {
                  setExpr('');
                  setResult('0');
                } else if (btn === 'DEL') {
                  setExpr((p) => p.slice(0, -1));
                } else if (btn === '=') {
                  handleEval();
                } else {
                  append(btn);
                }
              }}
              className={`h-9 rounded-lg text-xs font-mono font-semibold transition-colors ${
                btn === '='
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : btn === 'AC' || btn === 'DEL'
                  ? 'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              }`}
            >
              {btn}
            </button>
          ))}
        </div>

        {history.length > 0 && (
          <div className="text-[11px] font-mono text-[var(--text-muted)] space-y-0.5 max-h-20 overflow-y-auto">
            {history.map((h, i) => (
              <div key={i} className="truncate">
                {h}
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-[var(--border-subtle)] text-xs"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onStampResult(`${expr} = ${result}`);
              onClose();
            }}
            className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Stamp onto Board
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
