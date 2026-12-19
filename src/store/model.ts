import { create } from 'zustand';
import { defUsers, makeUnique, resolve } from '../model/doc';
import { EMPTY_SEL } from '../model/topology';
import { emptyDoc, type Doc, type Id, type Model } from '../model/types';
import { useApp } from './app';

// Command stack pe document: fiecare comandă e aplicată pe o copie; păstrăm starea anterioară.
// ponytail: snapshot întreg per comandă (O(document)); diff-uri dacă modelele devin mari.
interface ModelState {
  doc: Doc;
  path: Id[];          // instanțele deschise pentru editare (contextul activ)
  model: Model;        // containerul activ (derivat din doc + path)
  preview: Model | null; // rezultatul provizoriu al uneltei, pentru containerul activ
  past: Doc[];
  future: Doc[];
  commit(fn: (m: Model) => void): void;
  commitDoc(fn: (d: Doc, active: Model) => void): void;
  setPreview(fn: ((m: Model) => void) | null): void;
  setPath(path: Id[]): void;
  undo(): void;
  redo(): void;
}

const LIMIT = 100;
const derive = (doc: Doc, path: Id[]) => {
  const r = resolve(doc, path);
  return { doc, path: path.slice(0, r.depth), model: r.ents, preview: null };
};

export const useModel = create<ModelState>((set, get) => ({
  ...derive(emptyDoc(), []),
  past: [],
  future: [],
  commitDoc: (fn) => {
    const { doc, path, past } = get();
    const d = structuredClone(doc);
    fn(d, resolve(d, path).ents);
    set({ ...derive(d, path), past: [...past.slice(-LIMIT + 1), doc], future: [] });
  },
  commit: (fn) => get().commitDoc((_, m) => fn(m)),
  setPreview: (fn) => {
    if (!fn) return set({ preview: null });
    const m = structuredClone(get().model);
    fn(m);
    set({ preview: m });
  },
  // Deschide un context; grupurile partajate devin unice (ca la editarea în SketchUp).
  setPath: (path) => {
    const unique = (d: Doc, apply: boolean) => path.some((id, k) => {
      const ents = resolve(d, path.slice(0, k)).ents, inst = ents.instances[id], def = inst && d.defs[inst.def];
      const shared = def?.kind === 'group' && defUsers(d, def.id) > 1;
      if (shared && apply) makeUnique(d, ents, id);
      return shared && !apply;
    });
    if (unique(get().doc, false)) get().commitDoc((d) => { unique(d, true); });
    set(derive(get().doc, path));
    useApp.getState().setSelection(EMPTY_SEL);
  },
  undo: () => {
    const { doc, path, past, future } = get();
    if (past.length) set({ ...derive(past[past.length - 1], path), past: past.slice(0, -1), future: [doc, ...future] });
  },
  redo: () => {
    const { doc, path, past, future } = get();
    if (future.length) set({ ...derive(future[0], path), past: [...past, doc], future: future.slice(1) });
  },
}));
