import type { Vector3 } from 'three';
import { create } from 'zustand';
import type { ViewName } from '../geometry/camera';
import { EMPTY_SEL, type Selection } from '../model/topology';
import type { CamState } from '../model/types';

export type NavTool = 'orbit' | 'pan' | 'zoom';
export type ModelTool =
  | 'select' | 'line' | 'rect' | 'circle' | 'arc' | 'polygon'
  | 'pushpull' | 'move' | 'rotate' | 'scale' | 'offset' | 'followme'
  | 'eraser' | 'tape' | 'protractor' | 'paint' | 'section';
export type Tool = NavTool | ModelTool;
export type Projection = 'perspective' | 'parallel';
export const isNav = (t: Tool): t is NavTool => t === 'orbit' || t === 'pan' || t === 'zoom';

export interface ViewApi {
  setView(v: ViewName): void;
  zoomExtents(): void;
  getCamera(): CamState;
  setCamera(c: CamState): void;
}
export interface PreviewLine { pts: Vector3[]; color: number; dashed?: boolean }
export interface PreviewPoint { p: Vector3; color: number }
export interface ScreenRect { x0: number; y0: number; x1: number; y1: number; crossing: boolean }
export interface Preview {
  lines: PreviewLine[];
  points?: PreviewPoint[];
  marker?: PreviewPoint;
  label?: { text: string; x: number; y: number };
  rect?: ScreenRect;
}

interface AppState {
  tool: Tool;
  projection: Projection;
  view: ViewApi | null;
  preview: Preview;
  vcb: { label: string; value: string };
  typed: string;
  lock: Vector3 | null;
  selection: Selection;
  paintMaterial: number | null; // materialul găleții (null = implicit)
  setTool(t: Tool): void;
  toggleProjection(): void;
  setViewApi(a: ViewApi): void;
  setPreview(p: Preview): void;
  setVcb(label: string, value: string): void;
  setTyped(s: string): void;
  setLock(d: Vector3 | null): void;
  setSelection(s: Selection): void;
  setPaintMaterial(id: number | null): void;
}

export const EMPTY_PREVIEW: Preview = { lines: [] };

export const useApp = create<AppState>((set) => ({
  tool: 'select',
  projection: 'perspective',
  view: null,
  preview: EMPTY_PREVIEW,
  vcb: { label: '', value: '' },
  typed: '',
  lock: null,
  selection: EMPTY_SEL,
  paintMaterial: null,
  setTool: (tool) => set({ tool, preview: EMPTY_PREVIEW, typed: '', lock: null }),
  toggleProjection: () => set((s) => ({ projection: s.projection === 'perspective' ? 'parallel' : 'perspective' })),
  setViewApi: (view) => set({ view }),
  setPreview: (preview) => set({ preview }),
  setVcb: (label, value) => set({ vcb: { label, value } }),
  setTyped: (typed) => set({ typed }),
  setLock: (lock) => set({ lock }),
  setSelection: (selection) => set({ selection }),
  setPaintMaterial: (paintMaterial) => set({ paintMaterial }),
}));
