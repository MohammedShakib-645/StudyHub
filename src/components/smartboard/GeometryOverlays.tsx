import React, { useRef, useState } from 'react';
import { Compass, RotateCw, X } from 'lucide-react';

interface GeometryOverlaysProps {
  showRuler: boolean;
  showProtractor: boolean;
  showCompass: boolean;
  onCloseRuler: () => void;
  onCloseProtractor: () => void;
  onCloseCompass: () => void;
  onStampCompassCircle: (cx: number, cy: number, radius: number) => void;
}

export const GeometryOverlays: React.FC<GeometryOverlaysProps> = ({
  showRuler,
  showProtractor,
  showCompass,
  onCloseRuler,
  onCloseProtractor,
  onCloseCompass,
  onStampCompassCircle,
}) => {
  const [rulerPos, setRulerPos] = useState({ x: 140, y: 180, angle: 0 });
  const [protPos, setProtPos] = useState({ x: 260, y: 260, angle: 0 });
  const [compPos, setCompPos] = useState({ x: 420, y: 240, radius: 90 });

  const dragState = useRef<{
    target: 'ruler' | 'prot' | 'comp' | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ target: null, startX: 0, startY: 0, origX: 0, origY: 0 });

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragState.current;
    if (!d.target) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.target === 'ruler') setRulerPos((p) => ({ ...p, x: d.origX + dx, y: d.origY + dy }));
    if (d.target === 'prot') setProtPos((p) => ({ ...p, x: d.origX + dx, y: d.origY + dy }));
    if (d.target === 'comp') setCompPos((p) => ({ ...p, x: d.origX + dx, y: d.origY + dy }));
  };

  const endDrag = () => {
    dragState.current.target = null;
  };

  return (
    <div
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {/* Interactive Ruler */}
      {showRuler && (
        <div
          style={{
            transform: `translate(${rulerPos.x}px, ${rulerPos.y}px) rotate(${rulerPos.angle}deg)`,
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            dragState.current = {
              target: 'ruler',
              startX: e.clientX,
              startY: e.clientY,
              origX: rulerPos.x,
              origY: rulerPos.y,
            };
          }}
          className="pointer-events-auto absolute w-[420px] h-14 rounded-lg border border-amber-400/50 bg-amber-100/85 dark:bg-slate-800/90 backdrop-blur-sm shadow-xl cursor-grab active:cursor-grabbing select-none flex flex-col justify-between px-3 py-1.5"
        >
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-700 dark:text-slate-200">
            <span>RULER · {rulerPos.angle}°</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setRulerPos((p) => ({ ...p, angle: (p.angle + 15) % 360 }))}
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                title="Rotate +15°"
              >
                <RotateCw className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onCloseRuler}
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="flex justify-between items-end h-5 border-b border-slate-500/40">
            {Array.from({ length: 21 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center">
                <div
                  className={`w-px bg-slate-700 dark:bg-slate-300 ${
                    i % 5 === 0 ? 'h-3.5' : 'h-2'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Protractor */}
      {showProtractor && (
        <div
          style={{
            transform: `translate(${protPos.x}px, ${protPos.y}px) rotate(${protPos.angle}deg)`,
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            dragState.current = {
              target: 'prot',
              startX: e.clientX,
              startY: e.clientY,
              origX: protPos.x,
              origY: protPos.y,
            };
          }}
          className="pointer-events-auto absolute w-64 h-36 rounded-t-full border-2 border-cyan-400/60 bg-cyan-50/75 dark:bg-slate-800/80 backdrop-blur-sm shadow-xl cursor-grab active:cursor-grabbing select-none flex flex-col items-center justify-end pb-2"
        >
          <svg viewBox="0 0 200 100" className="absolute inset-0 w-full h-full pointer-events-none">
            {Array.from({ length: 19 }).map((_, idx) => {
              const deg = idx * 10;
              const rad = (deg * Math.PI) / 180;
              const x1 = 100 + Math.cos(rad) * 84;
              const y1 = 98 - Math.sin(rad) * 84;
              const x2 = 100 + Math.cos(rad) * 96;
              const y2 = 98 - Math.sin(rad) * 96;
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeWidth={deg % 30 === 0 ? 1.5 : 0.8}
                  className="text-cyan-700 dark:text-cyan-300"
                />
              );
            })}
          </svg>
          <div className="relative z-10 flex items-center gap-2 text-[10px] font-mono text-slate-800 dark:text-slate-100 bg-white/70 dark:bg-black/40 px-2 py-0.5 rounded-full">
            <span>0–180° ({protPos.angle}°)</span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setProtPos((p) => ({ ...p, angle: (p.angle + 15) % 360 }))}
              title="Rotate +15°"
            >
              <RotateCw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onCloseProtractor}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive Compass */}
      {showCompass && (
        <div
          style={{
            transform: `translate(${compPos.x}px, ${compPos.y}px)`,
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            dragState.current = {
              target: 'comp',
              startX: e.clientX,
              startY: e.clientY,
              origX: compPos.x,
              origY: compPos.y,
            };
          }}
          className="pointer-events-auto absolute rounded-xl border border-violet-400/50 bg-slate-900/90 text-white p-3 shadow-xl cursor-grab active:cursor-grabbing select-none w-52 space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="flex items-center gap-1 text-violet-300">
              <Compass className="h-3.5 w-3.5" />
              COMPASS
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onCloseCompass}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="text-[11px] text-slate-300">Radius: {compPos.radius}px</div>
          <input
            type="range"
            min={30}
            max={260}
            value={compPos.radius}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => setCompPos((p) => ({ ...p, radius: Number(e.target.value) }))}
            className="w-full accent-violet-500"
          />
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onStampCompassCircle(compPos.x + 100, compPos.y + 80, compPos.radius)}
            className="w-full h-7 rounded-md bg-violet-600 hover:bg-violet-500 text-xs font-medium"
          >
            Draw Circle Here
          </button>
        </div>
      )}
    </div>
  );
};
