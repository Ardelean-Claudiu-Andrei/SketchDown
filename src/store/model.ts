import { create } from 'zustand';
import { emptyModel, type Model } from '../model/types';

// Command stack: fiecare comandă e o funcție aplicată pe o copie; păstrăm starea anterioară.
// ponytail: snapshot întreg per comandă (O(model)); diff-uri dacă modelele devin mari.
interface ModelState {
  model: Model;
  past: Model[];
  future: Model[];
  commit(fn: (m: Model) => void): void;
  undo(): void;
  redo(): void;
}

const LIMIT = 100;

export const useModel = create<ModelState>((set, get) => ({
  model: emptyModel(),
  past: [],
  future: [],
  commit: (fn) => {
    const { model, past } = get();
    const m = structuredClone(model);
    fn(m);
    set({ model: m, past: [...past.slice(-LIMIT + 1), model], future: [] });
  },
  undo: () => {
    const { model, past, future } = get();
    if (past.length) set({ model: past[past.length - 1], past: past.slice(0, -1), future: [model, ...future] });
  },
  redo: () => {
    const { model, past, future } = get();
    if (future.length) set({ model: future[0], past: [...past, model], future: future.slice(1) });
  },
}));
