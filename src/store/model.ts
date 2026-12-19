import { create } from 'zustand';
import { emptyModel, type Model } from '../model/types';

// Command stack: fiecare comandă e o funcție aplicată pe o copie; păstrăm starea anterioară.
// ponytail: snapshot întreg per comandă (O(model)); diff-uri dacă modelele devin mari.
interface ModelState {
  model: Model;
  preview: Model | null; // rezultatul provizoriu al uneltei active (afișat în locul modelului)
  past: Model[];
  future: Model[];
  commit(fn: (m: Model) => void): void;
  setPreview(fn: ((m: Model) => void) | null): void;
  undo(): void;
  redo(): void;
}

const LIMIT = 100;

export const useModel = create<ModelState>((set, get) => ({
  model: emptyModel(),
  preview: null,
  past: [],
  future: [],
  commit: (fn) => {
    const { model, past } = get();
    const m = structuredClone(model);
    fn(m);
    set({ model: m, preview: null, past: [...past.slice(-LIMIT + 1), model], future: [] });
  },
  setPreview: (fn) => {
    if (!fn) return set({ preview: null });
    const m = structuredClone(get().model);
    fn(m);
    set({ preview: m });
  },
  undo: () => {
    const { model, past, future } = get();
    if (past.length) set({ model: past[past.length - 1], preview: null, past: past.slice(0, -1), future: [model, ...future] });
  },
  redo: () => {
    const { model, past, future } = get();
    if (future.length) set({ model: future[0], preview: null, past: [...past, model], future: future.slice(1) });
  },
}));
