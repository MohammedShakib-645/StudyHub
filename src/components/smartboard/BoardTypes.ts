export type BoardTool =
  | 'select'
  | 'lasso'
  | 'pen'
  | 'fountain'
  | 'pencil'
  | 'chalk'
  | 'marker'
  | 'highlighter'
  | 'glow'
  | 'eraser'
  | 'laser'
  | 'line'
  | 'dashed_line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'axes'
  | 'text'
  | 'sticky'
  | 'pan';

export type BoardBackground =
  | 'blackboard'
  | 'chalk_slate'
  | 'whiteboard'
  | 'dark_grid'
  | 'white_grid'
  | 'graph_paper'
  | 'coordinate_plane'
  | 'polar_grid'
  | 'ruled_notebook'
  | 'cornell_notes'
  | 'dotted_grid'
  | 'isometric_grid';

export const BOARD_BACKGROUNDS: { id: BoardBackground; label: string; dark: boolean }[] = [
  { id: 'blackboard', label: 'Blackboard', dark: true },
  { id: 'chalk_slate', label: 'Slate Board', dark: true },
  { id: 'whiteboard', label: 'Whiteboard', dark: false },
  { id: 'dark_grid', label: 'Dark Grid', dark: true },
  { id: 'white_grid', label: 'White Grid', dark: false },
  { id: 'graph_paper', label: 'Graph Paper', dark: false },
  { id: 'coordinate_plane', label: 'XY Plane', dark: true },
  { id: 'polar_grid', label: 'Polar Grid', dark: true },
  { id: 'ruled_notebook', label: 'Ruled Paper', dark: false },
  { id: 'cornell_notes', label: 'Cornell Notes', dark: false },
  { id: 'dotted_grid', label: 'Dotted Paper', dark: false },
  { id: 'isometric_grid', label: 'Isometric 3D', dark: false },
];

export interface StrokePoint {
  x: number;
  y: number;
  p: number; // pressure 0..1
}

export type BoardShapeKind =
  | 'line'
  | 'dashed_line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'axes';

export type BoardElement =
  | {
      id: string;
      kind: 'stroke';
      tool: 'pen' | 'fountain' | 'pencil' | 'chalk' | 'marker' | 'highlighter' | 'glow';
      color: string;
      size: number;
      points: StrokePoint[];
      layer?: number;
      groupId?: string;
      visible?: boolean;
      locked?: boolean;
    }
  | {
      id: string;
      kind: 'shape';
      shape: BoardShapeKind;
      color: string;
      size: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      fill?: string;
      layer?: number;
      groupId?: string;
      visible?: boolean;
      locked?: boolean;
    }
  | {
      id: string;
      kind: 'text';
      text: string;
      color: string;
      fontSize: number;
      x: number;
      y: number;
      isEquation?: boolean;
      layer?: number;
      groupId?: string;
      visible?: boolean;
      locked?: boolean;
    }
  | {
      id: string;
      kind: 'sticky';
      text: string;
      bgColor: string;
      x: number;
      y: number;
      width: number;
      height: number;
      layer?: number;
      groupId?: string;
      visible?: boolean;
      locked?: boolean;
    }
  | {
      id: string;
      kind: 'image';
      dataUrl: string;
      x: number;
      y: number;
      width: number;
      height: number;
      label?: string;
      layer?: number;
      groupId?: string;
      visible?: boolean;
      locked?: boolean;
    };

export interface SmartBoardPageData {
  id: string;
  title: string;
  background: BoardBackground;
  customBgColor?: string;
  pdfDataUrl?: string;
  pdfName?: string;
  elements: BoardElement[];
}

export interface SmartBoardRecord {
  id: string;
  title: string;
  subjectId?: string;
  pages: SmartBoardPageData[];
  activePageIndex: number;
  createdAt: string;
  updatedAt: string;
}

export const BOARD_COLORS = [
  '#f8fafc', // Chalk White
  '#0f172a', // Ink Black
  '#38bdf8', // Sky Blue
  '#818cf8', // Indigo
  '#a78bfa', // Violet
  '#34d399', // Emerald
  '#facc15', // Yellow
  '#fb923c', // Orange
  '#f87171', // Coral Red
];

export const STICKY_COLORS = [
  '#fef08a', // Classic Yellow
  '#bfdbfe', // Soft Blue
  '#bbf7d0', // Mint Green
  '#fbcfe8', // Rose
  '#ddd6fe', // Lavender
];
