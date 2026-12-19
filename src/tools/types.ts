import type { InferInput, Inference } from '../inference/infer';
import type { Model } from '../model/types';
import type { PreviewLine } from '../store/app';

export type InferOpts = Pick<InferInput, 'from' | 'plane' | 'planeOnly' | 'refEdges'>;

export interface ToolCtx {
  infer(opts?: InferOpts): Inference | null; // folosește poziția curentă a cursorului
  commit(fn: (m: Model) => void): void;
  model(): Model;
  dragged: boolean; // pointerup după o tragere (desenare prin tragere)
}

export interface ToolView { lines: PreviewLine[]; label?: string; measure?: string }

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
