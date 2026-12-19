// Fețe automate: pentru fiecare plan atins de muchii noi, reconstruim regiunile
// închise din muchiile coplanare (parcurgere „cea mai strânsă viraj la stânga”).
import { ShapeUtils, Vector2, Vector3 } from 'three';
import { area2, canonicalPlane, frame, onPlane, pointInPolygon, samePlane, to2D, type P2, type PlaneDef } from '../geometry/plane';
import { T, V } from '../geometry/vec';
import { pos } from './edges';
import type { Edge, Face, Id, Model } from './types';

const key = (a: Id, b: Id) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export const facePlane = (m: Model, f: Face) => canonicalPlane(V(f.normal), pos(m, f.outer[0]));

function adjacency(edges: Edge[]) {
  const adj = new Map<Id, Id[]>();
  for (const e of edges)
    for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) {
      if (!adj.has(x)) adj.set(x, []);
      adj.get(x)!.push(y);
    }
  return adj;
}

/** Planele în care pot apărea fețe noi: muchia + o muchie vecină necoliniară, sau o față existentă. */
function planesFor(m: Model, touched: Edge[]): PlaneDef[] {
  const adj = adjacency(Object.values(m.edges));
  const out: PlaneDef[] = [];
  const add = (pl: PlaneDef) => { if (!out.some((q) => samePlane(q, pl))) out.push(pl); };
  for (const e of touched) {
    const A = pos(m, e.a), B = pos(m, e.b), d = B.clone().sub(A).normalize();
    for (const [end, P] of [[e.a, A], [e.b, B]] as const)
      for (const o of adj.get(end) ?? []) {
        if (o === e.a || o === e.b) continue;
        const w = pos(m, o).sub(P), n = d.clone().cross(w);
        if (n.length() > 1e-6 * w.length()) add(canonicalPlane(n, A));
      }
    for (const f of Object.values(m.faces)) {
      const pl = facePlane(m, f);
      if (onPlane(pl, A) && onPlane(pl, B)) add(pl);
    }
  }
  return out;
}

interface Loop { ids: Id[]; area: number; comp: number; count: Map<string, number> }

/** Toate buclele (feţe ale grafului planar) din muchiile date. */
function traceLoops(edges: Edge[], p2: (id: Id) => P2): Loop[] {
  const adj = adjacency(edges);
  const comp = new Map<Id, number>();
  let c = 0;
  for (const s of adj.keys()) {
    if (comp.has(s)) continue;
    const st = [s];
    comp.set(s, c);
    while (st.length) for (const y of adj.get(st.pop()!)!) if (!comp.has(y)) { comp.set(y, c); st.push(y); }
    c++;
  }
  const ang = (a: Id, b: Id) => { const [ax, ay] = p2(a), [bx, by] = p2(b); return Math.atan2(by - ay, bx - ax); };
  // la v, venind din u: vecinul cu cel mai mare unghi CCW față de direcția înapoi (întoarcere doar la capăt mort)
  const next = (u: Id, v: Id) => {
    const back = ang(v, u);
    let best = u, bestA = -1;
    for (const w of adj.get(v)!) {
      if (w === u) continue;
      const a = (((ang(v, w) - back) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (a > bestA) { bestA = a; best = w; }
    }
    return best;
  };
  const seen = new Set<string>(), loops: Loop[] = [];
  for (const [u0, ns] of adj)
    for (const v0 of ns) {
      if (seen.has(`${u0}>${v0}`)) continue;
      const ids: Id[] = [], count = new Map<string, number>();
      let u = u0, v = v0, guard = 0;
      do {
        seen.add(`${u}>${v}`);
        ids.push(u);
        count.set(key(u, v), (count.get(key(u, v)) ?? 0) + 1);
        const w = next(u, v);
        u = v;
        v = w;
      } while ((u !== u0 || v !== v0) && guard++ < 1e5);
      loops.push({ ids, area: area2(ids.map(p2)), comp: comp.get(u0)!, count });
    }
  return loops;
}

/** Scoate „țepii” (x, y, x) lăsați de muchiile atârnate. */
export function stripSpikes(ids: Id[]): Id[] {
  const s = [...ids];
  for (let changed = true; changed && s.length > 2; ) {
    changed = false;
    for (let i = 0; i < s.length; i++) {
      const n = s.length, j = (i + 1) % n;
      if (s[(i + n - 1) % n] !== s[j]) continue;
      if (j > i) s.splice(i, 2);
      else { s.splice(i, 1); s.splice(0, 1); }
      changed = true;
      break;
    }
  }
  return s;
}

/** Un punct sigur în interiorul unui poligon cu găuri (centrul celui mai mare triunghi). */
export function interiorPoint(outer: P2[], holes: P2[][]): P2 {
  const c = outer.map((p) => new Vector2(...p)), hs = holes.map((h) => h.map((p) => new Vector2(...p)));
  const all = [...c, ...hs.flat()];
  let best: P2 = outer[0], bestA = -1;
  for (const [a, b, d] of ShapeUtils.triangulateShape(c, hs)) {
    const A = all[a], B = all[b], D = all[d];
    const ar = Math.abs((B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y));
    if (ar > bestA) { bestA = ar; best = [(A.x + B.x + D.x) / 3, (A.y + B.y + D.y) / 3]; }
  }
  return best;
}

const insideFace = (pt: P2, outer: P2[], holes: P2[][]) => pointInPolygon(pt, outer) && !holes.some((h) => pointInPolygon(pt, h));

/** Reconstruiește fețele în planele atinse de muchiile `touched`. */
export function rebuildFaces(m: Model, touched: Id[]) {
  const tEdges = touched.map((id) => m.edges[id]).filter(Boolean);
  const fresh = new Set(tEdges.map((e) => key(e.a, e.b)));
  for (const pl of planesFor(m, tEdges)) rebuildInPlane(m, pl, fresh);
}

/**
 * Recalculează regiunile din planul `pl`. O regiune devine față dacă e mărginită de o muchie din `fresh`
 * sau dacă stă în interiorul unei fețe vechi (din plan sau din `parents`, deja scoase din model).
 */
export function rebuildInPlane(m: Model, pl: PlaneDef, fresh: Set<string>, parents: Face[] = []) {
  const f = frame(pl.n);
  const p2 = (id: Id) => to2D(pos(m, id), f);
  const edges = Object.values(m.edges).filter((e) => onPlane(pl, pos(m, e.a)) && onPlane(pl, pos(m, e.b)));
  const old = [...Object.values(m.faces).filter((fc) => samePlane(facePlane(m, fc), pl)), ...parents]
    .map((fc) => ({ fc, outer: fc.outer.map(p2), holes: fc.holes.map((h) => h.map(p2)) }));
  for (const o of old) delete m.faces[o.fc.id];

  const loops = traceLoops(edges, p2);
  const regions = loops.filter((l) => l.area > 1e-10).map((l) => ({ loop: l, outer: stripSpikes(l.ids), holes: [] as Id[][] }));
  for (const h of loops.filter((l) => l.area < -1e-10)) {
    // conturul exterior al unei componente devine gaură în cea mai mică regiune (din altă componentă) care îl conține
    const pt = p2(h.ids[0]);
    let host: (typeof regions)[number] | undefined;
    for (const r of regions)
      if (r.loop.comp !== h.comp && pointInPolygon(pt, r.outer.map(p2)) && (!host || r.loop.area < host.loop.area)) host = r;
    host?.holes.push(stripSpikes(h.ids));
  }

  for (const r of regions) {
    const pt = interiorPoint(r.outer.map(p2), r.holes.map((h) => h.map(p2)));
    const parent = old.find((o) => insideFace(pt, o.outer, o.holes));
    const isNew = [...r.loop.count].some(([k, n]) => n === 1 && fresh.has(k));
    if (!parent && !isNew) continue;
    const flip = !!parent && V(parent.fc.normal).dot(pl.n) < 0;
    const id = m.nextId++;
    m.faces[id] = {
      id,
      outer: flip ? [...r.outer].reverse() : r.outer,
      holes: r.holes.map((h) => (flip ? [...h].reverse() : h)),
      normal: T(flip ? pl.n.clone().negate() : pl.n),
      ...(parent?.fc.material !== undefined ? { material: parent.fc.material } : {}),
    };
  }
}

export const faceNormal = (f: Face) => new Vector3(...f.normal);
