import type { Ray, Vector3 } from 'three';
import type { InferInput, Inference } from '../inference/infer';
import type { Selection } from '../model/topology';
import type { Id, Model } from '../model/types';
import type { PreviewLine, PreviewPoint, ScreenRect } from '../store/app';

export type InferOpts = Pick<InferInput, 'from' | 'plane' | 'planeOnly' | 'refEdges'> & { noLock?: boolean };
export type Pt = { x: number; y: number };

/** Entitatea de sub cursor. */
export interface Hit { kind: 'face' | 'edge' | 'guide' | 'instance'; id: Id; point: Vector3; normal?: Vector3 }

export interface ToolCtx {
  infer(opts?: InferOpts): Inference | null; // punct inteligent sub cursor
  pick(): Hit | null;
  commit(fn: (m: Model) => void): void;
  preview(fn: ((m: Model) => void) | null): void; // rezultat provizoriu afișat în viewport
  undo(): void;
  model(): Model;
  selection(): Selection;
  setSelection(s: Selection): void;
  mouse: Pt;
  ray: Ray;
  toScreen(p: Vector3): Pt;
  dragged: boolean; // a existat tragere de la pointerdown
  clicks: number;   // 1, 2 (dublu), 3 (triplu)
}

export interface ToolView { lines: PreviewLine[]; points?: PreviewPoint[]; rect?: ScreenRect; label?: string; measure?: string }

/** Interfața comună a uneltelor. */
export interface ToolModule {
  vcbLabel: string;
  onPointerDown(ctx: ToolCtx, e: PointerEvent): void;
  onPointerMove(ctx: ToolCtx, e: PointerEvent): void;
  onPointerUp?(ctx: ToolCtx, e: PointerEvent): void;
  onKeyDown?(ctx: ToolCtx, e: KeyboardEvent): boolean;
  onVcb?(ctx: ToolCtx, text: string): void;
  preview(): ToolView;
  reset(): void;
}
