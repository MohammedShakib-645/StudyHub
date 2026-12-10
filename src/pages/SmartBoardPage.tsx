import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle as CircleIcon,
  Clock,
  Compass,
  Copy,
  Diamond,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  FunctionSquare,
  GitBranch,
  Grid,
  Group,
  Hand,
  Highlighter,
  ImagePlus,
  Lasso,
  Layers,
  LineChart,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Pen,
  Pencil,
  Play,
  Plus,
  Redo2,
  Ruler,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Unlock,
  Video,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { getAllFromStore, putInStore, deleteFromStore } from '../db/studyhubDb';
import { createId } from '../utils/id';
import {
  BOARD_BACKGROUNDS,
  BOARD_COLORS,
  STICKY_COLORS,
  type BoardBackground,
  type BoardElement,
  type BoardShapeKind,
  type BoardTool,
  type SmartBoardRecord,
  type StrokePoint,
} from '../components/smartboard/BoardTypes';
import { GeometryOverlays } from '../components/smartboard/GeometryOverlays';
import { EquationGraphModal } from '../components/smartboard/EquationGraphModal';
import { ScientificCalculatorModal } from '../components/smartboard/ScientificCalculatorModal';
import { AiBoardAssistantModal } from '../components/smartboard/AiBoardAssistantModal';

function createDefaultBoard(subjectId?: string): SmartBoardRecord {
  const now = new Date().toISOString();
  return {
    id: createId('board'),
    title: 'Classroom Lecture Board',
    subjectId,
    activePageIndex: 0,
    createdAt: now,
    updatedAt: now,
    pages: [
      {
        id: createId('page'),
        title: 'Page 1',
        background: 'blackboard',
        elements: [],
      },
    ],
  };
}

function getElementBounds(el: BoardElement): { x: number; y: number; w: number; h: number } {
  if (el.kind === 'stroke') {
    if (el.points.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const pt of el.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
    return { x: minX - 8, y: minY - 8, w: maxX - minX + 16, h: maxY - minY + 16 };
  }
  if (el.kind === 'shape') {
    const x = Math.min(el.x1, el.x2);
    const y = Math.min(el.y1, el.y2);
    return { x, y, w: Math.abs(el.x2 - el.x1) || 20, h: Math.abs(el.y2 - el.y1) || 20 };
  }
  if (el.kind === 'text') {
    return { x: el.x, y: el.y - el.fontSize, w: Math.max(80, el.text.length * (el.fontSize * 0.58)), h: el.fontSize * 1.4 };
  }
  return { x: el.x, y: el.y, w: el.width, h: el.height };
}

function recognizeShapeFromStroke(points: StrokePoint[], color: string, size: number): BoardElement | null {
  if (points.length < 8) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  if (w < 24 && h < 24) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const startEndDist = Math.hypot(last.x - first.x, last.y - first.y);
  const diag = Math.hypot(w, h);

  // Straight line check
  let totalLen = 0;
  for (let i = 1; i < points.length; i++) {
    totalLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  if (startEndDist > diag * 0.85 && totalLen < startEndDist * 1.18) {
    return { id: createId('el'), kind: 'shape', shape: 'line', color, size, x1: first.x, y1: first.y, x2: last.x, y2: last.y };
  }

  // Closed shape check (Circle vs Rectangle)
  if (startEndDist < Math.max(40, diag * 0.28)) {
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = w / 2;
    const ry = h / 2;
    let radialErr = 0;
    for (const pt of points) {
      const norm = Math.hypot((pt.x - cx) / Math.max(1, rx), (pt.y - cy) / Math.max(1, ry));
      radialErr += Math.abs(norm - 1);
    }
    const avgErr = radialErr / points.length;
    if (avgErr < 0.2) {
      return { id: createId('el'), kind: 'shape', shape: 'circle', color, size, x1: minX, y1: minY, x2: maxX, y2: maxY };
    }
    // Check if stroke approximates a triangle (top narrower than bottom or diagonal area)
    const topPts = points.filter((p) => p.y < minY + h * 0.25);
    const botPts = points.filter((p) => p.y > maxY - h * 0.25);
    const topSpan = topPts.length ? Math.max(...topPts.map((p) => p.x)) - Math.min(...topPts.map((p) => p.x)) : w;
    const botSpan = botPts.length ? Math.max(...botPts.map((p) => p.x)) - Math.min(...botPts.map((p) => p.x)) : w;
    if (topSpan < botSpan * 0.45 || botSpan < topSpan * 0.45) {
      return { id: createId('el'), kind: 'shape', shape: 'triangle', color, size, x1: minX, y1: minY, x2: maxX, y2: maxY };
    }
    return { id: createId('el'), kind: 'shape', shape: 'rect', color, size, x1: minX, y1: minY, x2: maxX, y2: maxY };
  }

  return null;
}

function pointInPolygon(px: number, py: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export const SmartBoardPage: React.FC = () => {
  const { db, pushNotification } = useStudyHub();
  const [boards, setBoards] = useState<SmartBoardRecord[]>(() => [createDefaultBoard(db.subjects[0]?.id)]);
  const [activeBoardId, setActiveBoardId] = useState<string>('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  // Tooling state
  const [tool, setTool] = useState<BoardTool>('pen');
  const [color, setColor] = useState<string>('#f8fafc');
  const [customColors, setCustomColors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('studyhub_board_custom_colors');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [strokeSize, setStrokeSize] = useState<number>(3.5);
  const [textFontSize, setTextFontSize] = useState<number>(22);
  const [shapeRecognition, setShapeRecognition] = useState<boolean>(false);
  const [palmRejection, setPalmRejection] = useState<boolean>(false);
  const [fillShapes, setFillShapes] = useState<boolean>(false);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(false);

  // View & Panels
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeMenu, setActiveMenu] = useState<'shapes' | 'more' | 'paper' | 'export' | 'layers' | null>(null);
  const [pdfAnnotateMode, setPdfAnnotateMode] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(false);

  // Classroom Smart Tools: Spotlight, Curtain Shade & Timer
  const [spotlightActive, setSpotlightActive] = useState<boolean>(false);
  const [spotlightPos, setSpotlightPos] = useState<{ x: number; y: number }>({ x: 360, y: 260 });
  const [curtainHeight, setCurtainHeight] = useState<number>(0); // 0 = off, 20..90%
  const [timerOpen, setTimerOpen] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Geometry & Modals
  const [showRuler, setShowRuler] = useState(false);
  const [showProtractor, setShowProtractor] = useState(false);
  const [showCompass, setShowCompass] = useState(false);
  const [mathModal, setMathModal] = useState<'equation' | 'graph' | null>(null);
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  // History & Selection
  const [undoStack, setUndoStack] = useState<BoardElement[][]>([]);
  const [redoStack, setRedoStack] = useState<BoardElement[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<BoardElement | null>(null);

  // Text input overlay
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(null);

  // Refs for smooth 60fps Pointer Events rendering
  const boardWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<StrokePoint[] | null>(null);
  const activeShapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeShapeEndRef = useRef<{ x: number; y: number } | null>(null);
  const laserTrailRef = useRef<{ x: number; y: number; t: number }[]>([]);
  const isDrawingRef = useRef(false);
  const panDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const selectDragRef = useRef<{ id: string; lastX: number; lastY: number } | null>(null);
  const stylusSeenRef = useRef(false);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const lassoPointsRef = useRef<{ x: number; y: number }[] | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Load boards from IndexedDB v3
  useEffect(() => {
    getAllFromStore<SmartBoardRecord>('smartBoards')
      .then((loaded) => {
        const valid = loaded.filter((b) => Array.isArray(b.pages) && b.pages.length > 0);
        if (valid.length > 0) {
          const sorted = [...valid].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          setBoards(sorted);
          setActiveBoardId(sorted[0].id);
        } else {
          const initial = createDefaultBoard(db.subjects[0]?.id);
          setBoards([initial]);
          setActiveBoardId(initial.id);
          void putInStore('smartBoards', initial);
        }
      })
      .catch(() => {
        // Keep synchronous fallback board if IndexedDB is unavailable
      });
  }, []);

  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0] || null;
  const activePage = activeBoard?.pages[activeBoard.activePageIndex] || activeBoard?.pages[0] || null;

  const persistBoard = useCallback((updated: SmartBoardRecord) => {
    setSaveStatus('saving');
    const stamped = { ...updated, updatedAt: new Date().toISOString() };
    setBoards((prev) => prev.map((b) => (b.id === stamped.id ? stamped : b)));
    void putInStore('smartBoards', stamped).then(() => {
      setTimeout(() => setSaveStatus('saved'), 250);
    });
  }, []);

  const updateActivePageElements = useCallback(
    (updater: (els: BoardElement[]) => BoardElement[], pushUndo = true) => {
      if (!activeBoard || !activePage) return;
      if (pushUndo) {
        setUndoStack((prev) => [...prev.slice(-30), activePage.elements]);
        setRedoStack([]);
      }
      const nextElements = updater(activePage.elements);
      const nextPages = activeBoard.pages.map((p, idx) =>
        idx === activeBoard.activePageIndex ? { ...p, elements: nextElements } : p
      );
      persistBoard({ ...activeBoard, pages: nextPages });
    },
    [activeBoard, activePage, persistBoard]
  );

  // Canvas Redraw Engine
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activePage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Background texture (transparent if annotating an imported PDF)
    const bg = activePage.background;
    const isDarkBg =
      bg === 'blackboard' ||
      bg === 'chalk_slate' ||
      bg === 'dark_grid' ||
      bg === 'coordinate_plane' ||
      bg === 'polar_grid';

    ctx.clearRect(0, 0, rect.width, rect.height);
    if (!activePage.pdfDataUrl) {
      ctx.fillStyle =
        activePage.customBgColor ||
        (bg === 'blackboard'
          ? '#121b17'
          : bg === 'chalk_slate'
          ? '#171923'
          : bg === 'ruled_notebook' || bg === 'cornell_notes'
          ? '#fdfbf5'
          : isDarkBg
          ? '#0e141b'
          : '#f8fafc');
      ctx.fillRect(0, 0, rect.width, rect.height);
    }

    // Subtle matte vignette for blackboard & slate (when no custom solid color overrides it)
    if (!activePage.pdfDataUrl && !activePage.customBgColor && (bg === 'blackboard' || bg === 'chalk_slate')) {
      const grad = ctx.createRadialGradient(
        rect.width / 2,
        rect.height / 2,
        rect.width * 0.1,
        rect.width / 2,
        rect.height / 2,
        rect.width * 0.75
      );
      grad.addColorStop(0, bg === 'blackboard' ? 'rgba(30, 48, 39, 0.28)' : 'rgba(38, 43, 61, 0.25)');
      grad.addColorStop(1, 'rgba(7, 11, 9, 0.48)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, rect.height);
    }

    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    const startX = Math.floor(-pan.x / zoom / 40) * 40 - 40;
    const endX = startX + rect.width / zoom + 120;
    const startY = Math.floor(-pan.y / zoom / 40) * 40 - 40;
    const endY = startY + rect.height / zoom + 120;

    // Square grids, graph paper & coordinate plane
    if (bg === 'dark_grid' || bg === 'white_grid' || bg === 'graph_paper' || bg === 'coordinate_plane') {
      const step = bg === 'graph_paper' ? 16 : 32;
      const gx0 = Math.floor(-pan.x / zoom / step) * step;
      const gy0 = Math.floor(-pan.y / zoom / step) * step;

      ctx.strokeStyle = isDarkBg
        ? 'rgba(255,255,255,0.06)'
        : bg === 'graph_paper'
        ? 'rgba(37,99,235,0.11)'
        : 'rgba(15,23,42,0.07)';
      ctx.lineWidth = 1 / zoom;
      ctx.beginPath();
      for (let x = gx0; x <= endX; x += step) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
      }
      for (let y = gy0; y <= endY; y += step) {
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
      }
      ctx.stroke();

      // Major 5x lines for Engineering Graph Paper
      if (bg === 'graph_paper') {
        const major = step * 5;
        const mx0 = Math.floor(-pan.x / zoom / major) * major;
        const my0 = Math.floor(-pan.y / zoom / major) * major;
        ctx.strokeStyle = 'rgba(37,99,235,0.24)';
        ctx.lineWidth = 1.25 / zoom;
        ctx.beginPath();
        for (let x = mx0; x <= endX; x += major) {
          ctx.moveTo(x, startY);
          ctx.lineTo(x, endY);
        }
        for (let y = my0; y <= endY; y += major) {
          ctx.moveTo(startX, y);
          ctx.lineTo(endX, y);
        }
        ctx.stroke();
      }

      if (bg === 'coordinate_plane') {
        const ox = Math.round(rect.width / 2 / zoom / step) * step;
        const oy = Math.round(rect.height / 2 / zoom / step) * step;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.moveTo(startX, oy);
        ctx.lineTo(endX, oy);
        ctx.moveTo(ox, startY);
        ctx.lineTo(ox, endY);
        ctx.stroke();

        // Numbered axis ticks
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = `${11 / zoom}px Inter, sans-serif`;
        for (let i = -15; i <= 15; i++) {
          if (i === 0) continue;
          const tx = ox + i * step;
          const ty = oy - i * step;
          if (tx > startX && tx < endX) ctx.fillText(String(i), tx - 4 / zoom, oy + 14 / zoom);
          if (ty > startY && ty < endY) ctx.fillText(String(i), ox + 6 / zoom, ty + 4 / zoom);
        }
      }
    } else if (bg === 'polar_grid') {
      const ox = rect.width / 2 / zoom;
      const oy = rect.height / 2 / zoom;
      const maxR = Math.max(rect.width, rect.height) / zoom;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1 / zoom;
      for (let r = 40; r < maxR; r += 40) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let deg = 0; deg < 360; deg += 30) {
        const rad = (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(rad) * maxR, oy + Math.sin(rad) * maxR);
        ctx.stroke();
      }
    } else if (bg === 'ruled_notebook' || bg === 'cornell_notes') {
      const lineStep = 30;
      const ly0 = Math.floor(-pan.y / zoom / lineStep) * lineStep;
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
      ctx.lineWidth = 1 / zoom;
      ctx.beginPath();
      for (let y = ly0; y <= endY; y += lineStep) {
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
      }
      ctx.stroke();

      // Margin line
      const marginX = bg === 'cornell_notes' ? 210 : 90;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.42)';
      ctx.lineWidth = 1.5 / zoom;
      ctx.beginPath();
      ctx.moveTo(marginX, startY);
      ctx.lineTo(marginX, endY);
      ctx.stroke();

      if (bg === 'cornell_notes') {
        const headerY = 72;
        const summaryY = Math.max(420, rect.height / zoom - 110);
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.moveTo(startX, headerY);
        ctx.lineTo(endX, headerY);
        ctx.moveTo(startX, summaryY);
        ctx.lineTo(endX, summaryY);
        ctx.stroke();

        ctx.fillStyle = 'rgba(100, 116, 139, 0.75)';
        ctx.font = `600 ${11 / zoom}px Inter, sans-serif`;
        ctx.fillText('CUE / KEYWORDS', 24, headerY + 20);
        ctx.fillText('LECTURE NOTES & DIAGRAMS', marginX + 20, headerY + 20);
        ctx.fillText('SUMMARY', 24, summaryY + 20);
      }
    } else if (bg === 'dotted_grid') {
      const step = 24;
      const dx0 = Math.floor(-pan.x / zoom / step) * step;
      const dy0 = Math.floor(-pan.y / zoom / step) * step;
      ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
      for (let x = dx0; x <= endX; x += step) {
        for (let y = dy0; y <= endY; y += step) {
          ctx.fillRect(x - 1 / zoom, y - 1 / zoom, 2 / zoom, 2 / zoom);
        }
      }
    } else if (bg === 'isometric_grid') {
      const step = 36;
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.16)';
      ctx.lineWidth = 1 / zoom;
      const dx0 = Math.floor(-pan.x / zoom / step) * step;
      ctx.beginPath();
      // Vertical lines
      for (let x = dx0; x <= endX; x += step) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
      }
      // 30-degree diagonals
      const spanY = endY - startY;
      const tan30 = Math.tan(Math.PI / 6);
      for (let x = startX - spanY * 2; x <= endX + spanY * 2; x += step * 2) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x + spanY / tan30, endY);
        ctx.moveTo(x, startY);
        ctx.lineTo(x - spanY / tan30, endY);
      }
      ctx.stroke();
    }

    // 2. Render committed elements
    const drawStroke = (
      pts: StrokePoint[],
      strokeTool: 'pen' | 'fountain' | 'pencil' | 'chalk' | 'marker' | 'highlighter' | 'glow',
      strokeColor: string,
      baseSize: number
    ) => {
      if (pts.length === 0) return;
      ctx.save();
      ctx.lineCap = strokeTool === 'marker' ? 'square' : 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeColor;
      if (strokeTool === 'highlighter') {
        ctx.globalAlpha = 0.32;
        baseSize *= 3.4;
      } else if (strokeTool === 'pencil') {
        ctx.globalAlpha = 0.72;
      } else if (strokeTool === 'chalk') {
        ctx.globalAlpha = 0.85;
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 2.5;
        baseSize *= 1.45;
      } else if (strokeTool === 'marker') {
        baseSize *= 1.8;
      } else if (strokeTool === 'glow') {
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 14;
        baseSize *= 1.15;
      }

      if (pts.length === 1) {
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, (baseSize * (0.6 + pts[0].p * 0.8)) / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        const pressureMult =
          strokeTool === 'fountain'
            ? 0.35 + p1.p * 1.45
            : strokeTool === 'pen' || strokeTool === 'pencil'
            ? 0.55 + p1.p * 0.9
            : 1;
        ctx.lineWidth = Math.max(1, baseSize * pressureMult);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawShape = (
      shape: BoardShapeKind,
      sColor: string,
      sSize: number,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      fill?: string
    ) => {
      ctx.save();
      ctx.strokeStyle = sColor;
      ctx.lineWidth = sSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (shape === 'dashed_line') {
        ctx.setLineDash([sSize * 3, sSize * 2]);
      }
      ctx.beginPath();
      if (shape === 'line' || shape === 'dashed_line' || shape === 'arrow') {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (shape === 'arrow') {
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const headLen = Math.max(10, sSize * 3.2);
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
          ctx.stroke();
        }
      } else if (shape === 'rect') {
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
        }
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      } else if (shape === 'circle') {
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        const rx = Math.abs(x2 - x1) / 2;
        const ry = Math.abs(y2 - y1) / 2;
        ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.stroke();
      } else if (shape === 'triangle') {
        const midX = (x1 + x2) / 2;
        ctx.moveTo(midX, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x1, y2);
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.stroke();
      } else if (shape === 'diamond') {
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        ctx.moveTo(cx, y1);
        ctx.lineTo(x2, cy);
        ctx.lineTo(cx, y2);
        ctx.lineTo(x1, cy);
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.stroke();
      } else if (shape === 'star') {
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        const outerR = Math.max(10, Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 2);
        const innerR = outerR * 0.42;
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.stroke();
      } else if (shape === 'axes') {
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        // Horizontal axis
        ctx.moveTo(x1, cy);
        ctx.lineTo(x2, cy);
        // Vertical axis
        ctx.moveTo(cx, y2);
        ctx.lineTo(cx, y1);
        ctx.stroke();
        // Arrowheads
        const hLen = Math.max(8, sSize * 2.5);
        ctx.beginPath();
        ctx.moveTo(x2, cy);
        ctx.lineTo(x2 - hLen, cy - hLen * 0.5);
        ctx.moveTo(x2, cy);
        ctx.lineTo(x2 - hLen, cy + hLen * 0.5);
        ctx.moveTo(cx, y1);
        ctx.lineTo(cx - hLen * 0.5, y1 + hLen);
        ctx.moveTo(cx, y1);
        ctx.lineTo(cx + hLen * 0.5, y1 + hLen);
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const el of activePage.elements) {
      if (el.visible === false) continue;
      if (el.kind === 'image') {
        let img = imageCacheRef.current.get(el.dataUrl);
        if (!img) {
          img = new Image();
          img.src = el.dataUrl;
          img.onload = () => redrawCanvas();
          imageCacheRef.current.set(el.dataUrl, img);
        }
        if (img.complete) {
          ctx.drawImage(img, el.x, el.y, el.width, el.height);
        }
      } else if (el.kind === 'stroke') {
        drawStroke(el.points, el.tool, el.color, el.size);
      } else if (el.kind === 'shape') {
        drawShape(el.shape, el.color, el.size, el.x1, el.y1, el.x2, el.y2, el.fill);
      } else if (el.kind === 'text') {
        ctx.save();
        ctx.fillStyle = el.color;
        ctx.font = el.isEquation
          ? `600 ${el.fontSize}px "JetBrains Mono", monospace`
          : `500 ${el.fontSize}px Inter, sans-serif`;
        ctx.fillText(el.text, el.x, el.y);
        ctx.restore();
      } else if (el.kind === 'sticky') {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = el.bgColor;
        ctx.fillRect(el.x, el.y, el.width, el.height);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0f172a';
        ctx.font = '500 13px Inter, sans-serif';
        const words = el.text.split(' ');
        let line = '';
        let ly = el.y + 22;
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > el.width - 20) {
            ctx.fillText(line, el.x + 10, ly);
            line = w;
            ly += 18;
          } else {
            line = test;
          }
        }
        if (line) ctx.fillText(line, el.x + 10, ly);
        ctx.restore();
      }

      if (el.id === selectedId || selectedIds.includes(el.id)) {
        const b = getElementBounds(el);
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([5 / zoom, 4 / zoom]);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.restore();
      }
    }

    // 3. Active live stroke / shape / laser
    if (
      activeStrokeRef.current &&
      (tool === 'pen' ||
        tool === 'fountain' ||
        tool === 'pencil' ||
        tool === 'chalk' ||
        tool === 'marker' ||
        tool === 'highlighter' ||
        tool === 'glow')
    ) {
      drawStroke(activeStrokeRef.current, tool, color, strokeSize);
    }
    if (
      activeShapeStartRef.current &&
      activeShapeEndRef.current &&
      (tool === 'line' ||
        tool === 'dashed_line' ||
        tool === 'arrow' ||
        tool === 'rect' ||
        tool === 'circle' ||
        tool === 'triangle' ||
        tool === 'diamond' ||
        tool === 'star' ||
        tool === 'axes')
    ) {
      drawShape(
        tool,
        color,
        strokeSize,
        activeShapeStartRef.current.x,
        activeShapeStartRef.current.y,
        activeShapeEndRef.current.x,
        activeShapeEndRef.current.y,
        fillShapes ? `${color}28` : undefined
      );
    }

    if (lassoPointsRef.current && lassoPointsRef.current.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
      ctx.lineWidth = 1.8 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.beginPath();
      ctx.moveTo(lassoPointsRef.current[0].x, lassoPointsRef.current[0].y);
      for (let i = 1; i < lassoPointsRef.current.length; i++) {
        ctx.lineTo(lassoPointsRef.current[i].x, lassoPointsRef.current[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Laser trail
    const now = Date.now();
    laserTrailRef.current = laserTrailRef.current.filter((pt) => now - pt.t < 450);
    if (laserTrailRef.current.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 4 / zoom;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(laserTrailRef.current[0].x, laserTrailRef.current[0].y);
      for (let i = 1; i < laserTrailRef.current.length; i++) {
        ctx.lineTo(laserTrailRef.current[i].x, laserTrailRef.current[i].y);
      }
      ctx.stroke();
      ctx.restore();
      requestAnimationFrame(redrawCanvas);
    }

    ctx.restore();
  }, [activePage, pan, zoom, selectedId, selectedIds, tool, color, strokeSize, fillShapes]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  useEffect(() => {
    const onResize = () => redrawCanvas();
    window.addEventListener('resize', onResize);
    const el = canvasRef.current;
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => redrawCanvas());
      ro.observe(el);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [redrawCanvas]);

  const toWorldCoords = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    let x = (clientX - rect.left - pan.x) / zoom;
    let y = (clientY - rect.top - pan.y) / zoom;
    if (snapToGrid) {
      x = Math.round(x / 20) * 20;
      y = Math.round(y / 20) * 20;
    }
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'pen') stylusSeenRef.current = true;
    // Palm rejection: only ignore broad touch if stylus was used or contact size is a palm
    if (palmRejection && e.pointerType === 'touch' && (stylusSeenRef.current || (e.width > 45 && e.height > 45))) {
      return;
    }

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic/unsupported pointer capture
    }
    const pt = toWorldCoords(e.clientX, e.clientY);

    if (tool === 'pan' || e.button === 1) {
      panDragRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
      return;
    }

    if (tool === 'text') {
      setTextDraft({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    if (tool === 'sticky') {
      const noteText = window.prompt('Enter sticky note text:', 'Important exam formula!');
      if (noteText) {
        updateActivePageElements((els) => [
          ...els,
          {
            id: createId('el'),
            kind: 'sticky',
            text: noteText,
            bgColor: STICKY_COLORS[els.length % STICKY_COLORS.length],
            x: pt.x,
            y: pt.y,
            width: 190,
            height: 140,
          },
        ]);
      }
      return;
    }

    if (tool === 'select') {
      const hit = [...(activePage?.elements || [])]
        .reverse()
        .find((el) => {
          if (el.visible === false || el.locked) return false;
          const b = getElementBounds(el);
          return pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h;
        });
      if (hit) {
        const groupMembers = hit.groupId
          ? (activePage?.elements || []).filter((e) => e.groupId === hit.groupId).map((e) => e.id)
          : selectedIds.includes(hit.id)
          ? selectedIds
          : [hit.id];
        setSelectedId(hit.id);
        setSelectedIds(groupMembers);
        selectDragRef.current = { id: hit.id, lastX: pt.x, lastY: pt.y };
      } else {
        setSelectedId(null);
        setSelectedIds([]);
      }
      return;
    }

    if (tool === 'lasso') {
      isDrawingRef.current = true;
      lassoPointsRef.current = [pt];
      redrawCanvas();
      return;
    }

    if (tool === 'eraser') {
      isDrawingRef.current = true;
      updateActivePageElements((els) =>
        els.filter((el) => {
          const b = getElementBounds(el);
          return !(pt.x >= b.x - 10 && pt.x <= b.x + b.w + 10 && pt.y >= b.y - 10 && pt.y <= b.y + b.h + 10);
        })
      );
      return;
    }

    if (tool === 'laser') {
      isDrawingRef.current = true;
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: Date.now() });
      redrawCanvas();
      return;
    }

    if (
      tool === 'line' ||
      tool === 'dashed_line' ||
      tool === 'arrow' ||
      tool === 'rect' ||
      tool === 'circle' ||
      tool === 'triangle' ||
      tool === 'diamond' ||
      tool === 'star' ||
      tool === 'axes'
    ) {
      isDrawingRef.current = true;
      activeShapeStartRef.current = pt;
      activeShapeEndRef.current = pt;
      return;
    }

    if (
      tool === 'pen' ||
      tool === 'fountain' ||
      tool === 'pencil' ||
      tool === 'chalk' ||
      tool === 'marker' ||
      tool === 'highlighter' ||
      tool === 'glow'
    ) {
      isDrawingRef.current = true;
      activeStrokeRef.current = [{ x: pt.x, y: pt.y, p: e.pressure || 0.5 }];
      redrawCanvas();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (panDragRef.current) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setPan({ x: panDragRef.current.origX + dx, y: panDragRef.current.origY + dy });
      return;
    }

    const pt = toWorldCoords(e.clientX, e.clientY);

    if (selectDragRef.current) {
      const dx = pt.x - selectDragRef.current.lastX;
      const dy = pt.y - selectDragRef.current.lastY;
      selectDragRef.current.lastX = pt.x;
      selectDragRef.current.lastY = pt.y;
      const targetSet = new Set(selectedIds.length > 0 ? selectedIds : [selectDragRef.current.id]);
      updateActivePageElements(
        (els) =>
          els.map((el) => {
            if (!targetSet.has(el.id) || el.locked) return el;
            if (el.kind === 'stroke') {
              return { ...el, points: el.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
            }
            if (el.kind === 'shape') {
              return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
            }
            return { ...el, x: el.x + dx, y: el.y + dy };
          }),
        false
      );
      return;
    }

    if (!isDrawingRef.current) return;

    if (tool === 'lasso' && lassoPointsRef.current) {
      lassoPointsRef.current.push(pt);
      redrawCanvas();
      return;
    }

    if (tool === 'eraser') {
      updateActivePageElements(
        (els) =>
          els.filter((el) => {
            if (el.locked) return true;
            const b = getElementBounds(el);
            return !(pt.x >= b.x - 8 && pt.x <= b.x + b.w + 8 && pt.y >= b.y - 8 && pt.y <= b.y + b.h + 8);
          }),
        false
      );
      return;
    }

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: Date.now() });
      redrawCanvas();
      return;
    }

    if (activeShapeStartRef.current) {
      activeShapeEndRef.current = pt;
      redrawCanvas();
      return;
    }

    if (activeStrokeRef.current) {
      activeStrokeRef.current.push({ x: pt.x, y: pt.y, p: e.pressure || 0.5 });
      redrawCanvas();
    }
  };

  const handlePointerUp = () => {
    panDragRef.current = null;
    selectDragRef.current = null;
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (tool === 'lasso' && lassoPointsRef.current) {
      const poly = lassoPointsRef.current;
      lassoPointsRef.current = null;
      if (poly.length >= 3 && activePage) {
        const matched = activePage.elements
          .filter((el) => {
            if (el.visible === false || el.locked) return false;
            const b = getElementBounds(el);
            const cx = b.x + b.w / 2;
            const cy = b.y + b.h / 2;
            return pointInPolygon(cx, cy, poly);
          })
          .map((e) => e.id);
        setSelectedIds(matched);
        setSelectedId(matched[0] || null);
        if (matched.length > 0) setTool('select');
      }
      redrawCanvas();
      return;
    }

    if (
      activeShapeStartRef.current &&
      activeShapeEndRef.current &&
      (tool === 'line' ||
        tool === 'dashed_line' ||
        tool === 'arrow' ||
        tool === 'rect' ||
        tool === 'circle' ||
        tool === 'triangle' ||
        tool === 'diamond' ||
        tool === 'star' ||
        tool === 'axes')
    ) {
      const s = activeShapeStartRef.current;
      const en = activeShapeEndRef.current;
      activeShapeStartRef.current = null;
      activeShapeEndRef.current = null;
      updateActivePageElements((els) => [
        ...els,
        {
          id: createId('el'),
          kind: 'shape',
          shape: tool,
          color,
          size: strokeSize,
          x1: s.x,
          y1: s.y,
          x2: en.x,
          y2: en.y,
          fill: fillShapes ? `${color}28` : undefined,
        },
      ]);
      return;
    }

    if (
      activeStrokeRef.current &&
      (tool === 'pen' ||
        tool === 'fountain' ||
        tool === 'pencil' ||
        tool === 'chalk' ||
        tool === 'marker' ||
        tool === 'highlighter' ||
        tool === 'glow')
    ) {
      const pts = activeStrokeRef.current;
      activeStrokeRef.current = null;

      if (shapeRecognition) {
        const recognized = recognizeShapeFromStroke(pts, color, strokeSize);
        if (recognized) {
          updateActivePageElements((els) => [...els, recognized]);
          return;
        }
      }

      updateActivePageElements((els) => [
        ...els,
        { id: createId('el'), kind: 'stroke', tool, color, size: strokeSize, points: pts },
      ]);
    }
  };

  useEffect(() => {
    const finishStroke = () => {
      if (isDrawingRef.current || panDragRef.current || selectDragRef.current) {
        handlePointerUp();
      }
    };
    window.addEventListener('pointerup', finishStroke);
    window.addEventListener('pointercancel', finishStroke);
    return () => {
      window.removeEventListener('pointerup', finishStroke);
      window.removeEventListener('pointercancel', finishStroke);
    };
  });

  const handleUndo = () => {
    if (!activeBoard || !activePage || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, activePage.elements]);
    const nextPages = activeBoard.pages.map((p, i) =>
      i === activeBoard.activePageIndex ? { ...p, elements: prev } : p
    );
    persistBoard({ ...activeBoard, pages: nextPages });
  };

  const handleRedo = () => {
    if (!activeBoard || !activePage || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, activePage.elements]);
    const nextPages = activeBoard.pages.map((p, i) =>
      i === activeBoard.activePageIndex ? { ...p, elements: next } : p
    );
    persistBoard({ ...activeBoard, pages: nextPages });
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeBoard) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${activeBoard.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.png`;
    a.click();
    pushNotification('Smart Board Exported', 'Saved current board page as PNG.', 'success');
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleExportTxt = () => {
    if (!activeBoard) return;
    const lines: string[] = [`# ${activeBoard.title}`, ''];
    for (const p of activeBoard.pages) {
      lines.push(`## ${p.title}`);
      for (const el of p.elements) {
        if (el.kind === 'text') lines.push(el.isEquation ? `[Equation] ${el.text}` : el.text);
        else if (el.kind === 'sticky') lines.push(`[Sticky Note] ${el.text}`);
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBoard.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    pushNotification('Smart Board Exported', 'Saved board text & equations as TXT.', 'success');
  };

  const handleInsertImageFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      updateActivePageElements((els) => [
        ...els,
        { id: createId('el'), kind: 'image', dataUrl, x: 120, y: 100, width: 420, height: 300, label: file.name },
      ]);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleImportPdfFile = (file: File | undefined) => {
    if (!file || !activeBoard || !activePage) return;
    const reader = new FileReader();
    reader.onload = () => {
      const pdfDataUrl = String(reader.result || '');
      if (!pdfDataUrl) return;
      const nextPages = activeBoard.pages.map((p, idx) =>
        idx === activeBoard.activePageIndex
          ? { ...p, pdfDataUrl, pdfName: file.name }
          : p
      );
      persistBoard({ ...activeBoard, pages: nextPages });
      setPdfAnnotateMode(true);
      pushNotification('PDF Imported', `${file.name} loaded. Draw directly on top to annotate!`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const toggleRecording = () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      pushNotification('Recording Unavailable', 'MediaRecorder canvas capture is not supported in this browser.', 'warning');
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(activeBoard?.title || 'smartboard').replace(/[^a-z0-9]/gi, '_').toLowerCase()}_lecture.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        pushNotification('Recording Saved', 'Board presentation recording downloaded as WebM.', 'success');
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      pushNotification('Recording Started', 'Recording live Smart Board canvas.', 'info');
    } catch {
      pushNotification('Recording Error', 'Could not start canvas recording.', 'warning');
    }
  };

  const fitAllElements = () => {
    if (!activePage || activePage.elements.length === 0 || !canvasRef.current) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const el of activePage.elements) {
      if (el.visible === false) continue;
      const b = getElementBounds(el);
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w);
      maxY = Math.max(maxY, b.y + b.h);
    }
    if (!Number.isFinite(minX)) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const contentW = Math.max(100, maxX - minX + 80);
    const contentH = Math.max(100, maxY - minY + 80);
    const nextZoom = Math.max(0.25, Math.min(2, Math.min(rect.width / contentW, rect.height / contentH)));
    setZoom(nextZoom);
    setPan({
      x: rect.width / 2 - ((minX + maxX) / 2) * nextZoom,
      y: rect.height / 2 - ((minY + maxY) / 2) * nextZoom,
    });
  };

  const insertDiagramTemplate = (
    tpl: 'quadrant' | 'tree' | 'flowchart' | 'table' | 'circuit' | 'uml' | 'mindmap'
  ) => {
    const c = color;
    const newEls: BoardElement[] = [];
    if (tpl === 'quadrant') {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'axes', color: c, size: 2.5, x1: 220, y1: 100, x2: 620, y2: 420 },
        { id: createId('el'), kind: 'text', text: 'Q1 (+,+)', color: c, fontSize: 15, x: 470, y: 140 },
        { id: createId('el'), kind: 'text', text: 'Q2 (-,+)', color: c, fontSize: 15, x: 260, y: 140 },
        { id: createId('el'), kind: 'text', text: 'Q3 (-,-)', color: c, fontSize: 15, x: 260, y: 390 },
        { id: createId('el'), kind: 'text', text: 'Q4 (+,-)', color: c, fontSize: 15, x: 470, y: 390 }
      );
    } else if (tpl === 'tree') {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'circle', color: c, size: 2.5, x1: 390, y1: 80, x2: 450, y2: 140 },
        { id: createId('el'), kind: 'shape', shape: 'circle', color: c, size: 2.5, x1: 250, y1: 200, x2: 310, y2: 260 },
        { id: createId('el'), kind: 'shape', shape: 'circle', color: c, size: 2.5, x1: 530, y1: 200, x2: 590, y2: 260 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 400, y1: 132, x2: 295, y2: 205 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 440, y1: 132, x2: 545, y2: 205 },
        { id: createId('el'), kind: 'shape', shape: 'circle', color: c, size: 2.5, x1: 170, y1: 320, x2: 225, y2: 375 },
        { id: createId('el'), kind: 'shape', shape: 'circle', color: c, size: 2.5, x1: 325, y1: 320, x2: 380, y2: 375 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 265, y1: 255, x2: 210, y2: 324 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 295, y1: 255, x2: 342, y2: 324 }
      );
    } else if (tpl === 'flowchart') {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'rect', color: c, size: 2.5, x1: 330, y1: 70, x2: 490, y2: 120 },
        { id: createId('el'), kind: 'text', text: 'Start / Input', color: c, fontSize: 15, x: 365, y: 100 },
        { id: createId('el'), kind: 'shape', shape: 'arrow', color: c, size: 2.5, x1: 410, y1: 120, x2: 410, y2: 170 },
        { id: createId('el'), kind: 'shape', shape: 'rect', color: c, size: 2.5, x1: 320, y1: 170, x2: 500, y2: 230 },
        { id: createId('el'), kind: 'text', text: 'Process Step', color: c, fontSize: 15, x: 360, y: 205 },
        { id: createId('el'), kind: 'shape', shape: 'arrow', color: c, size: 2.5, x1: 410, y1: 230, x2: 410, y2: 280 },
        { id: createId('el'), kind: 'shape', shape: 'diamond', color: c, size: 2.5, x1: 330, y1: 280, x2: 490, y2: 380 },
        { id: createId('el'), kind: 'text', text: 'Condition?', color: c, fontSize: 14, x: 372, y: 335 }
      );
    } else if (tpl === 'circuit') {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'rect', color: c, size: 2, x1: 200, y1: 140, x2: 580, y2: 340 },
        { id: createId('el'), kind: 'shape', shape: 'rect', color: '#facc15', size: 2.5, x1: 340, y1: 122, x2: 440, y2: 158 },
        { id: createId('el'), kind: 'text', text: 'R₁ = 10Ω', color: '#facc15', fontSize: 14, x: 358, y: 112 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: '#38bdf8', size: 3, x1: 185, y1: 225, x2: 215, y2: 225 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: '#38bdf8', size: 2, x1: 192, y1: 240, x2: 208, y2: 240 },
        { id: createId('el'), kind: 'text', text: '+ 12V DC -', color: '#38bdf8', fontSize: 13, x: 110, y: 238 },
        { id: createId('el'), kind: 'shape', shape: 'circle', color: '#34d399', size: 2.5, x1: 562, y1: 220, x2: 598, y2: 256 },
        { id: createId('el'), kind: 'text', text: 'Load / LED', color: '#34d399', fontSize: 13, x: 608, y: 242 },
        { id: createId('el'), kind: 'text', text: 'GND (0V)', color: c, fontSize: 13, x: 365, y: 365 }
      );
    } else if (tpl === 'uml') {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'rect', color: c, size: 2.2, x1: 260, y1: 90, x2: 520, y2: 320 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 260, y1: 140, x2: 520, y2: 140 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 260, y1: 225, x2: 520, y2: 225 },
        { id: createId('el'), kind: 'text', text: 'ClassName', color: c, fontSize: 16, x: 345, y: 120 },
        { id: createId('el'), kind: 'text', text: '- id: string', color: c, fontSize: 13, x: 278, y: 168 },
        { id: createId('el'), kind: 'text', text: '- data: T[]', color: c, fontSize: 13, x: 278, y: 194 },
        { id: createId('el'), kind: 'text', text: '+ init(): void', color: c, fontSize: 13, x: 278, y: 254 },
        { id: createId('el'), kind: 'text', text: '+ process(): Result', color: c, fontSize: 13, x: 278, y: 282 }
      );
    } else if (tpl === 'mindmap') {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'circle', color: '#38bdf8', size: 2.5, x1: 330, y1: 185, x2: 470, y2: 265 },
        { id: createId('el'), kind: 'text', text: 'Core Topic', color: '#38bdf8', fontSize: 16, x: 360, y: 230 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 340, y1: 195, x2: 220, y2: 120 },
        { id: createId('el'), kind: 'shape', shape: 'rect', color: '#a78bfa', size: 2, x1: 110, y1: 85, x2: 230, y2: 130 },
        { id: createId('el'), kind: 'text', text: 'Branch 1', color: '#a78bfa', fontSize: 13, x: 138, y: 113 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 460, y1: 195, x2: 580, y2: 120 },
        { id: createId('el'), kind: 'shape', shape: 'rect', color: '#34d399', size: 2, x1: 570, y1: 85, x2: 690, y2: 130 },
        { id: createId('el'), kind: 'text', text: 'Branch 2', color: '#34d399', fontSize: 13, x: 598, y: 113 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 340, y1: 255, x2: 220, y2: 330 },
        { id: createId('el'), kind: 'shape', shape: 'rect', color: '#facc15', size: 2, x1: 110, y1: 320, x2: 230, y2: 365 },
        { id: createId('el'), kind: 'text', text: 'Branch 3', color: '#facc15', fontSize: 13, x: 138, y: 348 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 460, y1: 255, x2: 580, y2: 330 },
        { id: createId('el'), kind: 'shape', shape: 'rect', color: '#fb923c', size: 2, x1: 570, y1: 320, x2: 690, y2: 365 },
        { id: createId('el'), kind: 'text', text: 'Branch 4', color: '#fb923c', fontSize: 13, x: 598, y: 348 }
      );
    } else {
      newEls.push(
        { id: createId('el'), kind: 'shape', shape: 'rect', color: c, size: 2, x1: 180, y1: 100, x2: 640, y2: 340 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 410, y1: 100, x2: 410, y2: 340 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 2, x1: 180, y1: 160, x2: 640, y2: 160 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 1.5, x1: 180, y1: 220, x2: 640, y2: 220 },
        { id: createId('el'), kind: 'shape', shape: 'line', color: c, size: 1.5, x1: 180, y1: 280, x2: 640, y2: 280 },
        { id: createId('el'), kind: 'text', text: 'Topic / Column A', color: c, fontSize: 15, x: 225, y: 136 },
        { id: createId('el'), kind: 'text', text: 'Comparison / Column B', color: c, fontSize: 15, x: 440, y: 136 }
      );
    }
    updateActivePageElements((els) => [...els, ...newEls]);
    pushNotification('Template Added', 'Diagram template stamped onto the board.', 'success');
  };

  const deleteSelectedElement = useCallback(() => {
    const targets = new Set(selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []);
    if (targets.size === 0) return;
    updateActivePageElements((els) => els.filter((e) => !targets.has(e.id)));
    setSelectedId(null);
    setSelectedIds([]);
  }, [selectedId, selectedIds, updateActivePageElements]);

  const groupSelected = useCallback(() => {
    if (selectedIds.length < 2) return;
    const gid = createId('grp');
    const targetSet = new Set(selectedIds);
    updateActivePageElements((els) =>
      els.map((el) => (targetSet.has(el.id) ? { ...el, groupId: gid } : el))
    );
    pushNotification('Grouped', `${selectedIds.length} objects grouped together.`, 'success');
  }, [selectedIds, updateActivePageElements, pushNotification]);

  const ungroupSelected = useCallback(() => {
    const targets = new Set(selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []);
    if (targets.size === 0) return;
    updateActivePageElements((els) =>
      els.map((el) => (targets.has(el.id) ? { ...el, groupId: undefined } : el))
    );
  }, [selectedId, selectedIds, updateActivePageElements]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedId || selectedIds.length > 0)) {
        e.preventDefault();
        deleteSelectedElement();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g' && !e.shiftKey) {
        e.preventDefault();
        groupSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g' && e.shiftKey) {
        e.preventDefault();
        ungroupSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedId && activePage) {
        const found = activePage.elements.find((el) => el.id === selectedId);
        if (found) setClipboard(found);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard) {
        e.preventDefault();
        const copy = { ...clipboard, id: createId('el') };
        updateActivePageElements((els) => [...els, copy]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      setIsFullscreen(true);
      boardWrapperRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      setIsFullscreen(false);
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // Auto-switch white/black default ink when page background is light vs dark
  useEffect(() => {
    if (!activePage) return;
    const isLight = activePage.customBgColor
      ? parseInt(activePage.customBgColor.slice(1, 3), 16) * 0.299 +
          parseInt(activePage.customBgColor.slice(3, 5), 16) * 0.587 +
          parseInt(activePage.customBgColor.slice(5, 7), 16) * 0.114 >
        150
      : !(BOARD_BACKGROUNDS.find((b) => b.id === activePage.background)?.dark ?? true);
    if (isLight && (color.toLowerCase() === '#f8fafc' || color.toLowerCase() === '#ffffff')) {
      setColor('#0f172a');
    } else if (!isLight && color.toLowerCase() === '#0f172a') {
      setColor('#f8fafc');
    }
  }, [activePage?.id, activePage?.background, activePage?.customBgColor]);

  if (!activeBoard || !activePage) return null;

  const bottomQuickColors = ['#0f172a', '#ffffff', '#ef4444', '#2563eb', '#22c55e', '#facc15', '#a855f7'];
  const isShapeTool =
    tool === 'line' ||
    tool === 'dashed_line' ||
    tool === 'arrow' ||
    tool === 'rect' ||
    tool === 'circle' ||
    tool === 'triangle' ||
    tool === 'diamond' ||
    tool === 'star' ||
    tool === 'axes';

  return (
    <div
      ref={boardWrapperRef}
      className="relative w-full h-[calc(100vh-3.5rem)] bg-[#0b1120] text-slate-100 overflow-hidden select-none flex flex-col"
    >
      {/* TOP STUDIO HEADER */}
      <header className="z-30 flex items-center justify-between gap-2 px-2.5 sm:px-3.5 h-12 bg-[#0f172a] border-b border-slate-800/90 shrink-0 overflow-x-auto no-scrollbar">
        {/* Left: Brand + Smart Board Pill + Board Selector */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-800/90 border border-slate-700/70 text-xs font-semibold text-slate-100 shrink-0">
            <img src="/studyhub-logo.jpg" alt="StudyHub" className="h-5 w-5 rounded object-contain bg-white p-0.5" />
            <span className="hidden lg:inline">Smart Board</span>
          </div>

          <select
            aria-label="Select Board"
            value={activeBoard.id}
            onChange={(e) => setActiveBoardId(e.target.value)}
            className="h-7.5 px-2 rounded-lg border border-slate-700/80 bg-slate-900 text-xs text-slate-200 max-w-[130px]"
          >
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              const renamed = window.prompt('Rename board:', activeBoard.title);
              if (renamed && renamed.trim()) persistBoard({ ...activeBoard, title: renamed.trim() });
            }}
            title="Rename Board"
            className="h-7.5 w-7.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 inline-flex items-center justify-center shrink-0"
          >
            <Pencil className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nb = createDefaultBoard(db.subjects[0]?.id);
              nb.title = `Board ${boards.length + 1}`;
              setBoards((prev) => [nb, ...prev]);
              setActiveBoardId(nb.id);
              void putInStore('smartBoards', nb);
            }}
            title="New Board"
            className="h-7.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="h-3 w-3" />
            <span className="hidden sm:inline">New</span>
          </button>

          {boards.length > 1 && (
            <button
              type="button"
              onClick={() => {
                const remaining = boards.filter((b) => b.id !== activeBoard.id);
                setBoards(remaining);
                setActiveBoardId(remaining[0].id);
                void deleteFromStore('smartBoards', activeBoard.id);
              }}
              title="Delete Current Board"
              className="h-7.5 w-7.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-slate-700 text-rose-400 inline-flex items-center justify-center shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Right: Saved Status + Undo/Redo + Export + AI + Calc + Rec + Present */}
        <div className="flex items-center gap-1 shrink-0">
          <span
            title={saveStatus === 'saving' ? 'Saving...' : 'Saved'}
            className="hidden xl:inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 mr-1"
          >
            <Check className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">{saveStatus === 'saving' ? 'Saving...' : 'Saved'}</span>
          </span>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          {(selectedId || selectedIds.length > 0) && (
            <>
              {selectedIds.length >= 2 && (
                <button
                  type="button"
                  onClick={groupSelected}
                  title="Group Selected (Ctrl+G)"
                  className="h-8 px-2 rounded-lg bg-slate-800 border border-slate-700 text-xs inline-flex items-center gap-1 text-blue-300 hover:bg-slate-700"
                >
                  <Group className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const found = activePage.elements.find((e) => e.id === (selectedId || selectedIds[0]));
                  if (found) setClipboard(found);
                }}
                title="Copy Selected (Ctrl+C)"
                className="h-8 px-2 rounded-lg bg-slate-800 border border-slate-700 text-xs inline-flex items-center gap-1 text-slate-200 hover:bg-slate-700"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetSet = new Set(selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []);
                  updateActivePageElements((els) => [
                    ...els.filter((e) => !targetSet.has(e.id)),
                    ...els.filter((e) => targetSet.has(e.id)),
                  ]);
                }}
                title="Bring Selected to Front"
                className="h-8 px-2 rounded-lg bg-slate-800 border border-slate-700 text-xs inline-flex items-center gap-1 text-slate-200 hover:bg-slate-700"
              >
                <Layers className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={deleteSelectedElement}
                title="Delete Selected (Del)"
                className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs inline-flex items-center gap-1 text-rose-300 font-medium"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </button>
            </>
          )}
          {clipboard && (
            <button
              type="button"
              onClick={() => {
                const copy = { ...clipboard, id: createId('el') };
                updateActivePageElements((els) => [...els, copy]);
              }}
              className="h-8 px-2.5 rounded-lg bg-blue-600/25 text-blue-300 text-xs font-medium"
            >
              Paste
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (activePage.elements.length === 0) return;
              updateActivePageElements(() => []);
              setSelectedId(null);
            }}
            disabled={activePage.elements.length === 0}
            title="Clear Current Page"
            className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-slate-700 text-xs font-medium text-rose-400 inline-flex items-center gap-1 disabled:opacity-35"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActiveMenu((m) => (m === 'export' ? null : 'export'))}
              className="h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            {activeMenu === 'export' && (
              <div className="absolute right-0 top-10 z-40 w-36 rounded-xl border border-slate-700 bg-[#0f172a] p-1.5 shadow-2xl space-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    handleExportPng();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 flex items-center gap-2"
                >
                  <Download className="h-3.5 w-3.5 text-blue-400" />
                  Export PNG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleExportPdf();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 flex items-center gap-2"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-400" />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleExportTxt();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 flex items-center gap-2"
                >
                  <Type className="h-3.5 w-3.5 text-amber-400" />
                  Export TXT
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            title="AI Smart Board Assistant"
            className="h-8 px-2.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/40 text-xs font-medium text-violet-300 inline-flex items-center gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden md:inline">AI Assist</span>
          </button>

          <button
            type="button"
            onClick={() => setCalcModalOpen(true)}
            title="Scientific Calculator"
            className="hidden sm:inline-flex h-8 w-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 items-center justify-center text-slate-200"
          >
            <Calculator className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleRecording}
            title={isRecording ? 'Stop Recording' : 'Record Board Lecture'}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
              isRecording
                ? 'bg-rose-600 border-rose-500 text-white animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{isRecording ? 'Stop' : 'Rec'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMenu(null);
              setPresentationMode((p) => !p);
            }}
            className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              presentationMode
                ? 'bg-violet-600 text-white'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            <Play className="h-3 w-3 fill-current" />
            <span className="hidden sm:inline">{presentationMode ? 'Exit Present' : 'Present'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Fullscreen Board"
            className="h-8 w-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* MAIN 3-COLUMN STUDIO BODY */}
      <div className="relative flex-1 min-h-0 flex p-2 sm:p-2.5 gap-2.5">
        {/* LEFT LABELED TOOL RAIL */}
        {!presentationMode && (
          <aside className="relative z-30 w-14 sm:w-32 shrink-0 flex flex-col justify-between rounded-2xl bg-[#0f172a] border border-slate-800/90 p-1.5 shadow-xl">
            <div className="space-y-0.5 overflow-y-auto pr-0.5">
              {[
                { id: 'select' as const, icon: MousePointer2, label: 'Select' },
                { id: 'lasso' as const, icon: Lasso, label: 'Lasso' },
                { id: 'pen' as const, icon: Pen, label: 'Pen' },
                { id: 'fountain' as const, icon: Pen, label: 'Fountain' },
                { id: 'pencil' as const, icon: Pencil, label: 'Pencil' },
                { id: 'chalk' as const, icon: Sparkles, label: 'Chalk' },
                { id: 'marker' as const, icon: Sparkles, label: 'Marker' },
                { id: 'highlighter' as const, icon: Highlighter, label: 'Highlight' },
                { id: 'glow' as const, icon: Sparkles, label: 'Glow Pen' },
                { id: 'eraser' as const, icon: Eraser, label: 'Eraser' },
              ].map((t) => {
                const Icon = t.icon;
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => {
                      setTool(t.id);
                      setActiveMenu(null);
                    }}
                    className={`w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline truncate">{t.label}</span>
                  </button>
                );
              })}

              {/* Shapes Menu Trigger */}
              <button
                type="button"
                title="Shapes"
                onClick={() => setActiveMenu((m) => (m === 'shapes' ? null : 'shapes'))}
                className={`w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium transition-colors ${
                  isShapeTool || activeMenu === 'shapes'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Square className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline truncate">Shapes</span>
              </button>

              {[
                { id: 'text' as const, icon: Type, label: 'Text' },
                { id: 'sticky' as const, icon: StickyNote, label: 'Sticky Note' },
              ].map((t) => {
                const Icon = t.icon;
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => {
                      setTool(t.id);
                      setActiveMenu(null);
                    }}
                    className={`w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline truncate">{t.label}</span>
                  </button>
                );
              })}

              {/* Image Upload */}
              <label
                title="Insert Image"
                className="w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white cursor-pointer"
              >
                <ImagePlus className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline truncate">Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleInsertImageFile(e.target.files?.[0])}
                  className="hidden"
                />
              </label>

              {/* Equation Modal */}
              <button
                type="button"
                title="Equation"
                onClick={() => {
                  setMathModal('equation');
                  setActiveMenu(null);
                }}
                className="w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white"
              >
                <FunctionSquare className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline truncate">Equation</span>
              </button>

              {/* Ruler Toggle */}
              <button
                type="button"
                title="Ruler"
                onClick={() => {
                  setShowRuler((v) => !v);
                  setActiveMenu(null);
                }}
                className={`w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium transition-colors ${
                  showRuler
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Ruler className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline truncate">Ruler</span>
              </button>

              {/* More Tools Popover Trigger */}
              <button
                type="button"
                title="More Smart Tools"
                onClick={() => setActiveMenu((m) => (m === 'more' ? null : 'more'))}
                className={`w-full h-8.5 px-2 rounded-xl flex items-center justify-center sm:justify-start gap-2.5 text-xs font-medium transition-colors ${
                  activeMenu === 'more'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <MoreHorizontal className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline truncate">More</span>
              </button>
            </div>

            {/* Bottom of Left Rail: Quick Board Mode & Paper/Grid Picker */}
            <div className="pt-2 mt-1 border-t border-slate-800 flex items-center justify-around gap-1">
              <button
                type="button"
                title="Paper & Grid Styles"
                onClick={() => setActiveMenu((m) => (m === 'paper' ? null : 'paper'))}
                className={`h-7 w-7 rounded-full flex items-center justify-center border ${
                  activeMenu === 'paper'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Toggle Blackboard / Whiteboard"
                onClick={() => {
                  const nextBg: BoardBackground = activePage.background === 'whiteboard' ? 'blackboard' : 'whiteboard';
                  const nextPages = activeBoard.pages.map((p, idx) =>
                    idx === activeBoard.activePageIndex
                      ? { ...p, background: nextBg, customBgColor: undefined }
                      : p
                  );
                  persistBoard({ ...activeBoard, pages: nextPages });
                  setColor(nextBg === 'whiteboard' ? '#0f172a' : '#f8fafc');
                }}
                className="h-5 w-5 rounded-full border border-slate-500 shadow-inner"
                style={{
                  backgroundColor: activePage.background === 'whiteboard' ? '#f8fafc' : '#121b17',
                }}
              />
            </div>

            {/* POPOVER: SHAPES */}
            {activeMenu === 'shapes' && (
              <div className="absolute left-full top-16 ml-2 z-40 w-60 rounded-2xl border border-slate-700 bg-[#0f172a] p-3 shadow-2xl space-y-2.5 text-xs">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Shapes & Axes
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['line', 'Line', Minus],
                      ['dashed_line', 'Dashed', MoreHorizontal],
                      ['arrow', 'Arrow', ArrowUpRight],
                      ['rect', 'Rect', Square],
                      ['circle', 'Circle', CircleIcon],
                      ['triangle', 'Triangle', Triangle],
                      ['diamond', 'Diamond', Diamond],
                      ['star', 'Star', Star],
                      ['axes', 'XY Axes', Grid],
                    ] as [BoardShapeKind, string, React.ComponentType<{ className?: string }>][]
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setTool(id);
                        setActiveMenu(null);
                      }}
                      className={`h-12 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] ${
                        tool === id ? 'bg-blue-600 text-white' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <label className="flex items-center justify-between cursor-pointer text-slate-300">
                    <span>Fill Shapes</span>
                    <input type="checkbox" checked={fillShapes} onChange={(e) => setFillShapes(e.target.checked)} />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer text-slate-300">
                    <span>Snap to Grid</span>
                    <input type="checkbox" checked={snapToGrid} onChange={(e) => setSnapToGrid(e.target.checked)} />
                  </label>
                </div>
              </div>
            )}

            {/* POPOVER: PAPER & GRID (12 STYLES + CUSTOM COLOR) */}
            {activeMenu === 'paper' && (
              <div className="absolute left-full bottom-2 ml-2 z-40 w-64 rounded-2xl border border-slate-700 bg-[#0f172a] p-3 shadow-2xl space-y-2.5 text-xs">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Paper & Surface ({BOARD_BACKGROUNDS.length} Styles)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BOARD_BACKGROUNDS.map((bgItem) => (
                    <button
                      key={bgItem.id}
                      type="button"
                      onClick={() => {
                        const nextPages = activeBoard.pages.map((p, idx) =>
                          idx === activeBoard.activePageIndex
                            ? { ...p, background: bgItem.id, customBgColor: undefined }
                            : p
                        );
                        persistBoard({ ...activeBoard, pages: nextPages });
                        if (!bgItem.dark) {
                          if (color === '#f8fafc') setColor('#0f172a');
                        } else if (color === '#0f172a') {
                          setColor('#f8fafc');
                        }
                        setActiveMenu(null);
                      }}
                      className={`h-7.5 px-2 rounded-lg border text-[11px] truncate ${
                        activePage.background === bgItem.id
                          ? 'border-blue-500 bg-blue-600/20 text-blue-300 font-medium'
                          : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {bgItem.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="color"
                      value={activePage.customBgColor || '#121b17'}
                      onChange={(e) => {
                        const nextBg = e.target.value;
                        const nextPages = activeBoard.pages.map((p, idx) =>
                          idx === activeBoard.activePageIndex ? { ...p, customBgColor: nextBg } : p
                        );
                        persistBoard({ ...activeBoard, pages: nextPages });
                      }}
                      className="h-6 w-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                    Custom Board Color
                  </label>
                  {activePage.customBgColor && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextPages = activeBoard.pages.map((p, idx) =>
                          idx === activeBoard.activePageIndex ? { ...p, customBgColor: undefined } : p
                        );
                        persistBoard({ ...activeBoard, pages: nextPages });
                      }}
                      className="text-[10px] text-rose-400 hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* POPOVER: MORE SMART TOOLS */}
            {activeMenu === 'more' && (
              <div className="absolute left-full bottom-8 ml-2 z-40 w-68 rounded-2xl border border-slate-700 bg-[#0f172a] p-3 shadow-2xl space-y-2.5 text-xs">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Graph, Geometry & Classroom
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTool('pencil');
                      setActiveMenu(null);
                    }}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${tool === 'pencil' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Pencil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool('laser');
                      setActiveMenu(null);
                    }}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${tool === 'laser' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Laser
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMathModal('graph');
                      setActiveMenu(null);
                    }}
                    className="h-8 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                  >
                    <LineChart className="h-3.5 w-3.5 text-blue-400" />
                    Plot Graph
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowProtractor((v) => !v)}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${showProtractor ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Protractor
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCompass((v) => !v)}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${showCompass ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Compass
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpotlightActive((v) => !v);
                      setActiveMenu(null);
                    }}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${spotlightActive ? 'bg-amber-500 text-black font-medium' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Spotlight
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurtainHeight((h) => (h > 0 ? 0 : 45));
                      setActiveMenu(null);
                    }}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${curtainHeight > 0 ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Screen Shade
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerOpen((v) => !v);
                      setActiveMenu(null);
                    }}
                    className={`h-8 px-2 rounded-lg flex items-center gap-1.5 ${timerOpen ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'}`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Timer
                  </button>
                  <label className="cursor-pointer h-8 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5">
                    <FileUp className="h-3.5 w-3.5 text-amber-400" />
                    Import PDF
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => {
                        handleImportPdfFile(e.target.files?.[0]);
                        setActiveMenu(null);
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setActiveMenu('layers')}
                    className="h-8 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                  >
                    <Layers className="h-3.5 w-3.5 text-cyan-400" />
                    Layers ({activePage.elements.length})
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <GitBranch className="h-3 w-3" />
                    Engineering & Study Templates
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => { insertDiagramTemplate('circuit'); setActiveMenu(null); }} className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      Circuit
                    </button>
                    <button type="button" onClick={() => { insertDiagramTemplate('uml'); setActiveMenu(null); }} className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      UML Class
                    </button>
                    <button type="button" onClick={() => { insertDiagramTemplate('mindmap'); setActiveMenu(null); }} className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      Mind Map
                    </button>
                    <button type="button" onClick={() => { insertDiagramTemplate('flowchart'); setActiveMenu(null); }} className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      Flowchart
                    </button>
                    <button type="button" onClick={() => { insertDiagramTemplate('tree'); setActiveMenu(null); }} className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      Binary Tree
                    </button>
                    <button type="button" onClick={() => { insertDiagramTemplate('quadrant'); setActiveMenu(null); }} className="h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      4-Quadrant
                    </button>
                    <button type="button" onClick={() => { insertDiagramTemplate('table'); setActiveMenu(null); }} className="col-span-2 h-7 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px]">
                      2-Column Table
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-1.5 text-slate-300">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Shape Recognition</span>
                    <input type="checkbox" checked={shapeRecognition} onChange={(e) => setShapeRecognition(e.target.checked)} />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Palm Rejection</span>
                    <input type="checkbox" checked={palmRejection} onChange={(e) => setPalmRejection(e.target.checked)} />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      updateActivePageElements(() => []);
                      setActiveMenu(null);
                    }}
                    className="w-full h-7 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 font-medium"
                  >
                    Clear Current Page
                  </button>
                </div>
              </div>
            )}
            {/* POPOVER: LAYERS MANAGER */}
            {activeMenu === 'layers' && (
              <div className="absolute left-full bottom-4 ml-2 z-40 w-72 rounded-2xl border border-slate-700 bg-[#0f172a] p-3 shadow-2xl space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Layers ({activePage.elements.length})
                  </span>
                  <button type="button" onClick={() => setActiveMenu(null)} className="text-[11px] text-slate-400 hover:text-white">
                    Close
                  </button>
                </div>
                {activePage.elements.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-3 text-center">No elements on this page yet.</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {[...activePage.elements].reverse().map((el, revIdx) => {
                      const realIdx = activePage.elements.length - 1 - revIdx;
                      const label =
                        el.kind === 'text'
                          ? el.text.slice(0, 18)
                          : el.kind === 'sticky'
                          ? `Note: ${el.text.slice(0, 14)}`
                          : el.kind === 'shape'
                          ? `Shape: ${el.shape}`
                          : el.kind === 'image'
                          ? el.label || 'Image'
                          : `Stroke (${el.tool})`;
                      return (
                        <div
                          key={el.id}
                          className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border ${
                            selectedId === el.id || selectedIds.includes(el.id)
                              ? 'border-blue-500 bg-blue-600/15'
                              : 'border-slate-800 bg-slate-900/70'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(el.id);
                              setSelectedIds([el.id]);
                            }}
                            className="flex-1 text-left truncate text-[11px] text-slate-200"
                          >
                            {label}
                          </button>
                          <button
                            type="button"
                            title={el.visible === false ? 'Show Layer' : 'Hide Layer'}
                            onClick={() =>
                              updateActivePageElements((els) =>
                                els.map((item) =>
                                  item.id === el.id ? { ...item, visible: item.visible === false } : item
                                )
                              )
                            }
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            {el.visible === false ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </button>
                          <button
                            type="button"
                            title={el.locked ? 'Unlock Layer' : 'Lock Layer'}
                            onClick={() =>
                              updateActivePageElements((els) =>
                                els.map((item) =>
                                  item.id === el.id ? { ...item, locked: !item.locked } : item
                                )
                              )
                            }
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            {el.locked ? <Lock className="h-3 w-3 text-amber-400" /> : <Unlock className="h-3 w-3" />}
                          </button>
                          <button
                            type="button"
                            title="Move Up"
                            disabled={realIdx >= activePage.elements.length - 1}
                            onClick={() =>
                              updateActivePageElements((els) => {
                                const arr = [...els];
                                [arr[realIdx], arr[realIdx + 1]] = [arr[realIdx + 1], arr[realIdx]];
                                return arr;
                              })
                            }
                            className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30"
                          >
                            <ChevronUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Move Down"
                            disabled={realIdx <= 0}
                            onClick={() =>
                              updateActivePageElements((els) => {
                                const arr = [...els];
                                [arr[realIdx], arr[realIdx - 1]] = [arr[realIdx - 1], arr[realIdx]];
                                return arr;
                              })
                            }
                            className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30"
                          >
                            <ChevronDown className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </aside>
        )}

        {/* CENTER FRAMED CANVAS */}
        <div className="relative flex-1 min-w-0 rounded-2xl overflow-hidden border border-slate-800/90 shadow-2xl bg-[#0a0e17]">
          {activePage.pdfDataUrl && (
            <>
              <iframe
                title={activePage.pdfName || 'Imported PDF'}
                src={activePage.pdfDataUrl}
                className="absolute inset-0 w-full h-full border-0 bg-white"
              />
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-[11px] text-slate-200 shadow-lg">
                <span className="truncate max-w-[140px]">{activePage.pdfName || 'PDF'}</span>
                <button
                  type="button"
                  onClick={() => setPdfAnnotateMode((v) => !v)}
                  className={`px-2 py-0.5 rounded-full font-medium ${
                    pdfAnnotateMode ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {pdfAnnotateMode ? 'Annotating' : 'Scroll PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextPages = activeBoard.pages.map((p, idx) =>
                      idx === activeBoard.activePageIndex ? { ...p, pdfDataUrl: undefined, pdfName: undefined } : p
                    );
                    persistBoard({ ...activeBoard, pages: nextPages });
                  }}
                  className="text-rose-400 hover:underline"
                >
                  Remove
                </button>
              </div>
            </>
          )}
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (activeMenu) setActiveMenu(null);
              handlePointerDown(e);
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={(e) => {
              if (e.ctrlKey) {
                e.preventDefault();
                setZoom((z) => Math.max(0.15, Math.min(4, z - e.deltaY * 0.001)));
              }
            }}
            className={`relative z-10 w-full h-full touch-none cursor-crosshair ${
              activePage.pdfDataUrl && !pdfAnnotateMode ? 'pointer-events-none' : ''
            }`}
          />

        {/* INLINE TEXT INPUT OVERLAY */}
        {textDraft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (textDraft.value.trim()) {
                updateActivePageElements((els) => [
                  ...els,
                  {
                    id: createId('el'),
                    kind: 'text',
                    text: textDraft.value.trim(),
                    color,
                    fontSize: textFontSize,
                    x: textDraft.x,
                    y: textDraft.y,
                  },
                ]);
              }
              setTextDraft(null);
            }}
            style={{ left: textDraft.x * zoom + pan.x, top: textDraft.y * zoom + pan.y }}
            className="absolute z-30 flex gap-1"
          >
            <input
              autoFocus
              value={textDraft.value}
              onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
              placeholder="Type text..."
              className="h-8 px-2.5 rounded-lg border border-blue-500 bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] shadow-lg"
            />
            <button type="submit" className="h-8 px-2.5 rounded-lg bg-blue-600 text-white text-xs">
              Add
            </button>
          </form>
        )}

        {/* GEOMETRY OVERLAYS (RULER, PROTRACTOR, COMPASS) */}
        <GeometryOverlays
          showRuler={showRuler}
          showProtractor={showProtractor}
          showCompass={showCompass}
          onCloseRuler={() => setShowRuler(false)}
          onCloseProtractor={() => setShowProtractor(false)}
          onCloseCompass={() => setShowCompass(false)}
          onStampCompassCircle={(cx, cy, r) =>
            updateActivePageElements((els) => [
              ...els,
              {
                id: createId('el'),
                kind: 'shape',
                shape: 'circle',
                color,
                size: strokeSize,
                x1: cx - r,
                y1: cy - r,
                x2: cx + r,
                y2: cy + r,
              },
            ])
          }
        />

        {/* SPOTLIGHT OVERLAY */}
        {spotlightActive && (
          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setSpotlightPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }}
            style={{
              background: `radial-gradient(circle 140px at ${spotlightPos.x}px ${spotlightPos.y}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0.78) 100%)`,
            }}
            className="absolute inset-0 z-10 pointer-events-auto cursor-none"
          >
            <button
              type="button"
              onClick={() => setSpotlightActive(false)}
              className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-medium shadow-lg cursor-pointer"
            >
              Exit Spotlight
            </button>
          </div>
        )}

        {/* SCREEN SHADE / CURTAIN */}
        {curtainHeight > 0 && (
          <div
            style={{ height: `${curtainHeight}%` }}
            className="absolute top-0 left-0 right-0 z-25 bg-slate-900/95 border-b-4 border-blue-500 flex flex-col justify-end items-center pb-2 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-xs text-slate-200">
              <span>Screen Shade ({curtainHeight}%)</span>
              <button
                type="button"
                onClick={() => setCurtainHeight((h) => Math.max(15, h - 15))}
                className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600"
              >
                Reveal More
              </button>
              <button
                type="button"
                onClick={() => setCurtainHeight((h) => Math.min(90, h + 15))}
                className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600"
              >
                Cover More
              </button>
              <button
                type="button"
                onClick={() => setCurtainHeight(0)}
                className="px-2 py-0.5 rounded bg-rose-600 text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* FLOATING CLASSROOM TIMER */}
        {timerOpen && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-xl text-xs">
            <Clock className="h-3.5 w-3.5 text-blue-400" />
            <span className="font-mono font-semibold tabular-nums">
              {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
              {String(timerSeconds % 60).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="px-2 py-0.5 rounded bg-blue-600 text-white"
            >
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(0);
              }}
              className="px-2 py-0.5 rounded bg-[var(--bg-elevated)]"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setTimerOpen(false)}
              className="text-[var(--text-muted)] hover:text-rose-400"
            >
              ×
            </button>
          </div>
        )}

        </div>

        {/* RIGHT PAGES THUMBNAIL STRIP */}
        {!presentationMode && (
          <aside className="hidden md:flex flex-col w-28 lg:w-32 shrink-0 rounded-2xl bg-[#0f172a] border border-slate-800/90 p-2 shadow-xl">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-800">
              <span className="text-xs font-semibold text-slate-200">Pages</span>
              <button
                type="button"
                title="Add Page"
                onClick={() => {
                  const newPage = {
                    id: createId('page'),
                    title: `Page ${activeBoard.pages.length + 1}`,
                    background: activePage.background,
                    elements: [],
                  };
                  persistBoard({
                    ...activeBoard,
                    pages: [...activeBoard.pages, newPage],
                    activePageIndex: activeBoard.pages.length,
                  });
                }}
                className="h-5 w-5 rounded-md hover:bg-slate-800 text-slate-300 flex items-center justify-center"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-2">
              {activeBoard.pages.map((p, idx) => {
                const isDark =
                  BOARD_BACKGROUNDS.find((b) => b.id === p.background)?.dark ?? true;
                const active = idx === activeBoard.activePageIndex;
                return (
                  <div
                    key={p.id}
                    className={`group relative w-full rounded-xl p-1 transition-all border ${
                      active
                        ? 'border-blue-500 ring-2 ring-blue-500/30 bg-blue-600/10'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => persistBoard({ ...activeBoard, activePageIndex: idx })}
                      onDoubleClick={() => {
                        const renamed = window.prompt('Rename page:', p.title);
                        if (renamed && renamed.trim()) {
                          const nextPages = activeBoard.pages.map((pg, i) =>
                            i === idx ? { ...pg, title: renamed.trim() } : pg
                          );
                          persistBoard({ ...activeBoard, pages: nextPages });
                        }
                      }}
                      title="Click to switch · Double-click to rename"
                      className="w-full text-left block"
                    >
                      <div
                        className="w-full aspect-video rounded-lg border border-slate-700/60 flex items-center justify-center relative overflow-hidden"
                        style={{
                          backgroundColor: p.customBgColor || (isDark ? '#0b101b' : '#f8fafc'),
                        }}
                      >
                        <span className={`text-[10px] font-medium truncate px-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {p.title}
                        </span>
                        <span className="absolute bottom-0.5 right-1 rounded bg-black/60 px-1 text-[9px] font-mono text-slate-200">
                          {p.elements.length}
                        </span>
                      </div>
                    </button>
                    {activeBoard.pages.length > 1 && (
                      <button
                        type="button"
                        title="Delete Page"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextPages = activeBoard.pages.filter((_, i) => i !== idx);
                          const nextIdx = Math.min(activeBoard.activePageIndex, nextPages.length - 1);
                          persistBoard({ ...activeBoard, pages: nextPages, activePageIndex: nextIdx });
                        }}
                        className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-rose-600 text-white text-[10px] flex items-center justify-center shadow transition-opacity"
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  const newPage = {
                    id: createId('page'),
                    title: `Page ${activeBoard.pages.length + 1}`,
                    background: activePage.background,
                    elements: [],
                  };
                  persistBoard({
                    ...activeBoard,
                    pages: [...activeBoard.pages, newPage],
                    activePageIndex: activeBoard.pages.length,
                  });
                }}
                className="w-full h-9 rounded-xl border border-dashed border-slate-700 hover:border-blue-500 text-[11px] font-medium text-slate-300 hover:text-white flex items-center justify-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Page
              </button>
            </div>

            {boards.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const remaining = boards.filter((b) => b.id !== activeBoard.id);
                  setBoards(remaining);
                  setActiveBoardId(remaining[0].id);
                  void deleteFromStore('smartBoards', activeBoard.id);
                }}
                className="mt-1 inline-flex items-center justify-center gap-1 h-7 rounded-lg border border-rose-500/30 text-[10px] text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            )}
          </aside>
        )}
      </div>

      {/* BOTTOM FLOATING CONTROL DOCK */}
      <footer className="z-30 flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1 bg-[#0b1120] shrink-0">
        <div className="hidden sm:block w-24" />

        <div className="flex flex-wrap items-center justify-center gap-2 mx-auto">
          {/* Quick Colors + Custom Picker Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0f172a] border border-slate-800 shadow-lg">
            {bottomQuickColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                title={c}
                className={`h-4.5 w-4.5 rounded-full border transition-transform ${
                  color.toLowerCase() === c.toLowerCase()
                    ? 'ring-2 ring-blue-500 scale-115 border-white'
                    : 'border-white/20 hover:scale-105'
                }`}
              />
            ))}
            {customColors.slice(-2).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                title={c}
                className={`h-4.5 w-4.5 rounded-full border ${
                  color.toLowerCase() === c.toLowerCase()
                    ? 'ring-2 ring-blue-500 scale-115 border-white'
                    : 'border-white/20'
                }`}
              />
            ))}
            <label
              title="Custom Ink Color"
              className="h-4.5 w-4.5 rounded-full border border-dashed border-blue-400 flex items-center justify-center text-[10px] font-bold text-blue-400 cursor-pointer hover:bg-blue-500/15"
            >
              +
              <input
                type="color"
                value={color}
                onChange={(e) => {
                  const next = e.target.value;
                  setColor(next);
                  if (!BOARD_COLORS.includes(next) && !customColors.includes(next)) {
                    const updated = [...customColors.slice(-5), next];
                    setCustomColors(updated);
                    try {
                      localStorage.setItem('studyhub_board_custom_colors', JSON.stringify(updated));
                    } catch {
                      // ignore
                    }
                  }
                }}
                className="sr-only"
              />
            </label>
          </div>

          {/* Stroke Width Stepper */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0f172a] border border-slate-800 shadow-lg text-xs">
            <button
              type="button"
              onClick={() => setStrokeSize((s) => Math.max(1, Number((s - 1).toFixed(1))))}
              className="h-6 w-6 rounded-md hover:bg-slate-800 text-slate-300 flex items-center justify-center"
            >
              −
            </button>
            <span className="font-mono text-xs w-6 text-center text-slate-100">
              {Math.round(strokeSize)}
            </span>
            <button
              type="button"
              onClick={() => setStrokeSize((s) => Math.min(20, Number((s + 1).toFixed(1))))}
              className="h-6 w-6 rounded-md hover:bg-slate-800 text-slate-300 flex items-center justify-center"
            >
              +
            </button>
          </div>

          {tool === 'text' && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0f172a] border border-slate-800 shadow-lg text-[11px]">
              <span className="text-slate-400 px-1">Text</span>
              {[16, 22, 30, 40].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTextFontSize(sz)}
                  className={`h-6 px-1.5 rounded-md font-mono ${
                    textFontSize === sz ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          )}

          {/* Page Stepper */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0f172a] border border-slate-800 shadow-lg text-xs">
            <button
              type="button"
              disabled={activeBoard.activePageIndex === 0}
              onClick={() =>
                persistBoard({
                  ...activeBoard,
                  activePageIndex: Math.max(0, activeBoard.activePageIndex - 1),
                })
              }
              className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-800 disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[11px] px-1.5 text-slate-200">
              {activeBoard.activePageIndex + 1} / {activeBoard.pages.length}
            </span>
            <button
              type="button"
              disabled={activeBoard.activePageIndex >= activeBoard.pages.length - 1}
              onClick={() =>
                persistBoard({
                  ...activeBoard,
                  activePageIndex: Math.min(
                    activeBoard.pages.length - 1,
                    activeBoard.activePageIndex + 1
                  ),
                })
              }
              className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-800 disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Pan & Zoom Controls */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0f172a] border border-slate-800 shadow-lg text-xs">
            <button
              type="button"
              title="Pan Canvas"
              onClick={() => setTool(tool === 'pan' ? 'pen' : 'pan')}
              className={`h-6 w-6 rounded-md flex items-center justify-center ${
                tool === 'pan' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Zoom Out"
              onClick={() => setZoom((z) => Math.max(0.15, z - 0.15))}
              className="h-6 w-6 rounded-md flex items-center justify-center text-slate-300 hover:bg-slate-800"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Zoom In"
              onClick={() => setZoom((z) => Math.min(4, z + 0.15))}
              className="h-6 w-6 rounded-md flex items-center justify-center text-slate-300 hover:bg-slate-800"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Fit All Elements"
              onClick={fitAllElements}
              className="h-6 px-1.5 rounded-md text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Fit
            </button>
            <button
              type="button"
              title="Reset Zoom & Pan"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="font-mono text-[11px] px-1.5 text-slate-200 hover:text-blue-400"
            >
              {Math.round(zoom * 100)}%
            </button>
          </div>
        </div>

        {/* Bottom-Right Fullscreen Button */}
        <button
          type="button"
          onClick={toggleFullscreen}
          className="h-8.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg shrink-0"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
        </button>
      </footer>

      {/* Equation & Graph Modal */}
      {mathModal && (
        <EquationGraphModal
          open={Boolean(mathModal)}
          mode={mathModal}
          darkTheme={BOARD_BACKGROUNDS.find((b) => b.id === activePage.background)?.dark ?? true}
          onClose={() => setMathModal(null)}
          onInsertEquation={(eq) =>
            updateActivePageElements((els) => [
              ...els,
              { id: createId('el'), kind: 'text', text: eq, color, fontSize: textFontSize, x: 160, y: 180, isEquation: true },
            ])
          }
          onInsertGraph={(dataUrl, label) =>
            updateActivePageElements((els) => [
              ...els,
              { id: createId('el'), kind: 'image', dataUrl, x: 140, y: 120, width: 480, height: 340, label },
            ])
          }
        />
      )}

      {/* Scientific Calculator Modal */}
      <ScientificCalculatorModal
        open={calcModalOpen}
        onClose={() => setCalcModalOpen(false)}
        onStampResult={(resText) =>
          updateActivePageElements((els) => [
            ...els,
            { id: createId('el'), kind: 'text', text: resText, color, fontSize: textFontSize, x: 180, y: 200, isEquation: true },
          ])
        }
      />

      {/* AI Smart Board Assistant Modal */}
      <AiBoardAssistantModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        captureBoardImage={() => canvasRef.current?.toDataURL('image/png')}
        boardTextContext={activeBoard.pages
          .map((p) =>
            `${p.title}:\n` +
            p.elements
              .filter((e) => e.kind === 'text' || e.kind === 'sticky')
              .map((e) => (e.kind === 'text' || e.kind === 'sticky' ? `- ${e.text}` : ''))
              .join('\n')
          )
          .join('\n\n')}
        aiConfig={{
          provider: db.settings.aiProvider || 'gemini',
          apiKey: db.settings.aiApiKey || '',
          model: db.settings.aiModel || 'gemini-2.5-flash',
          ollamaUrl: db.settings.ollamaUrl || 'http://localhost:11434',
        }}
        onStampToBoard={(text) =>
          updateActivePageElements((els) => [
            ...els,
            {
              id: createId('el'),
              kind: 'sticky',
              text,
              bgColor: STICKY_COLORS[els.length % STICKY_COLORS.length],
              x: 160,
              y: 140,
              width: 300,
              height: 210,
            },
          ])
        }
      />
    </div>
  );
};
