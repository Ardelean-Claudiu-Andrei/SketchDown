import type { Vector3 } from 'three';
import { create } from 'zustand';
import type { ViewName } from '../geometry/camera';

export type NavTool = 'orbit' | 'pan' | 'zoom';
export type DrawTool = 'line' | 'rect' | 'circle' | 'arc' | 'polygon';
export type Tool = NavTool | DrawTool;
export type Projection = 'perspective' | 'parallel';
export const isNav = (t: Tool): t is NavTool => t === 'orbit' || t === 'pan' || t === 'zoom';

export interface ViewApi {
  setView(v: ViewName): void;
  zoomExtents(): void;
}
export interface PreviewLine { pts: Vector3[]; color: number }
export interface Preview {
  lines: PreviewLine[];
  marker?: { p: Vector3; color: number };
  label?: { text: string; x: number; y: number };
}

interface AppState {
  tool: Tool;
  projection: Projection;
  view: ViewApi | null;
  preview: Preview;
  vcb: { label: string; value: string };
  typed: string;
  lock: Vector3 | null;
  setTool(t: Tool): void;
  toggleProjection(): void;
  setViewApi(a: ViewApi): void;
  setPreview(p: Preview): void;
  setVcb(label: string, value: string): void;
  setTyped(s: string): void;
  setLock(d: Vector3 | null): void;
}

export const EMPTY_PREVIEW: Preview = { lines: [] };

export const useApp = create<AppState>((set) => ({
  tool: 'line',
  projection: 'perspective',
  view: null,
  preview: EMPTY_PREVIEW,
  vcb: { label: 'Lungime', value: '' },
  typed: '',
  lock: null,
  setTool: (tool) => set({ tool, preview: EMPTY_PREVIEW, typed: '', lock: null }),
  toggleProjection: () => set((s) => ({ projection: s.projection === 'perspective' ? 'parallel' : 'perspective' })),
  setViewApi: (view) => set({ view }),
  setPreview: (preview) => set({ preview }),
  setVcb: (label, value) => set({ vcb: { label, value } }),
  setTyped: (typed) => set({ typed }),
  setLock: (lock) => set({ lock }),
}));
