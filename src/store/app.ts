import { create } from 'zustand';
import type { ViewName } from '../geometry/camera';

export type Tool = 'orbit' | 'pan' | 'zoom';
export type Projection = 'perspective' | 'parallel';

// API-ul imperativ al camerei, înregistrat de viewport
export interface ViewApi {
  setView(v: ViewName): void;
  zoomExtents(): void;
}

interface AppState {
  tool: Tool;
  projection: Projection;
  view: ViewApi | null;
  setTool(t: Tool): void;
  toggleProjection(): void;
  setViewApi(a: ViewApi): void;
}

export const useApp = create<AppState>((set) => ({
  tool: 'orbit',
  projection: 'perspective',
  view: null,
  setTool: (tool) => set({ tool }),
  toggleProjection: () => set((s) => ({ projection: s.projection === 'perspective' ? 'parallel' : 'perspective' })),
  setViewApi: (view) => set({ view }),
}));
