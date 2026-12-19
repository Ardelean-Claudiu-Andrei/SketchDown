import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { followMe, orderPath } from './followme';
import { offsetFace, offsetPolygon, signedDistance } from './offset';
import { drawPolyline, drawSegments } from './ops';
import { pushPull } from './pushpull';
import { copySelection, deleteEdges, selectionVertices, transformVertices, weld } from './topology';
import { emptyModel, type Model } from './types';

const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const count = (m: Model) => [Object.keys(m.vertices).length, Object.keys(m.edges).length, Object.keys(m.faces).length];
const square = (m: Model, x0 = 0, y0 = 0, s = 2) => drawPolyline(m, [v(x0, y0), v(x0 + s, y0), v(x0 + s, y0 + s), v(x0, y0 + s)], true);
const faces = (m: Model) => Object.values(m.faces);
const box = () => { const m = emptyModel(); square(m); pushPull(m, faces(m)[0].id, 1); return m; };
const topFace = (m: Model) => faces(m).find((f) => f.normal[2] > 0.99 && Object.values(m.vertices).some((x) => x.p[2] > 0))!;

describe('push/pull', () => {
  it('față liberă → cutie închisă (8 vârfuri, 12 muchii, 6 fețe), normale spre exterior', () => {
    const m = box();
    expect(count(m)).toEqual([8, 12, 6]);
    const zs = faces(m).map((f) => f.normal[2]).sort();
    expect(zs[0]).toBeCloseTo(-1); // baza privește în jos
    expect(zs[5]).toBeCloseTo(1);  // capacul privește în sus
  });

  it('capacul cutiei alunecă (fără geometrie nouă)', () => {
    const m = box();
    pushPull(m, topFace(m).id, 1.5);
    expect(count(m)).toEqual([8, 12, 6]);
    expect(Math.max(...Object.values(m.vertices).map((x) => x.p[2]))).toBeCloseTo(2.5);
  });

  it('dreptunghi pe capac împins în jos → buzunar', () => {
    const m = box();
    drawPolyline(m, [v(0.5, 0.5, 1), v(1.5, 0.5, 1), v(1.5, 1.5, 1), v(0.5, 1.5, 1)], true);
    const inner = faces(m).find((f) => f.outer.length === 4 && f.holes.length === 0 && f.normal[2] > 0.99 && Object.values(m.vertices).find((x) => x.id === f.outer[0])!.p[0] === 0.5)!;
    pushPull(m, inner.id, -0.4);
    // 6 fețe ale cutiei (capacul are acum o gaură) + 4 pereți + fundul buzunarului
    expect(faces(m)).toHaveLength(11);
    expect(faces(m).some((f) => f.holes.length === 1)).toBe(true);
  });
});

describe('ștergere', () => {
  it('muchia dintre două fețe coplanare → se lipesc', () => {
    const m = emptyModel();
    square(m);
    drawSegments(m, [[v(1, 0), v(1, 2)]]);
    expect(faces(m)).toHaveLength(2);
    const mid = Object.values(m.edges).find((e) => m.vertices[e.a].p[0] === 1 && m.vertices[e.b].p[0] === 1)!;
    deleteEdges(m, [mid.id]);
    expect(faces(m)).toHaveLength(1);
  });

  it('muchie de contur → fața dispare, vârfurile orfane se curăță', () => {
    const m = emptyModel();
    square(m);
    deleteEdges(m, [+Object.keys(m.edges)[0]]);
    expect(count(m)).toEqual([4, 3, 0]);
  });
});

describe('transformări și copiere', () => {
  it('rotația actualizează normala', () => {
    const m = emptyModel();
    square(m);
    const f = faces(m)[0];
    transformVertices(m, selectionVertices(m, { edges: [], faces: [f.id], instances: [] }), new Matrix4().makeRotationX(Math.PI / 2));
    expect(Math.abs(m.faces[f.id].normal[1])).toBeCloseTo(1);
  });

  it('oglindirea inversează bucla, normala rămâne spre exterior', () => {
    const m = box(), before = topFace(m).id;
    transformVertices(m, new Set(Object.keys(m.vertices).map(Number)), new Matrix4().makeScale(1, 1, -1));
    expect(m.faces[before].normal[2]).toBeCloseTo(-1);
  });

  it('copie + sudare la contact', () => {
    const m = emptyModel();
    square(m);
    const c = copySelection(m, { edges: [], faces: [faces(m)[0].id], instances: [] });
    const vids = selectionVertices(m, c);
    transformVertices(m, vids, new Matrix4().makeTranslation(2, 0, 0));
    weld(m, vids);
    expect(count(m)).toEqual([6, 7, 2]); // pătratele împart o muchie
  });
});

describe('offset', () => {
  it('pătrat decalat spre interior', () => {
    const Q = offsetPolygon([[0, 0], [2, 0], [2, 2], [0, 2]], 0.5);
    expect(Q[0][0]).toBeCloseTo(0.5);
    expect(Q[0][1]).toBeCloseTo(0.5);
    expect(signedDistance([1, 1], [[0, 0], [2, 0], [2, 2], [0, 2]])).toBeCloseTo(1);
    expect(signedDistance([3, 1], [[0, 0], [2, 0], [2, 2], [0, 2]])).toBeCloseTo(-1);
  });

  it('offset pe față → inel + față interioară', () => {
    const m = emptyModel();
    square(m);
    expect(offsetFace(m, faces(m)[0].id, 0.5)).toBe(true);
    expect(faces(m)).toHaveLength(2);
    expect(offsetFace(m, faces(m)[0].id, 5)).toBe(false); // prea mult
  });
});

describe('follow me', () => {
  it('profil pătrat pe un drum în L → 8 pereți + 2 capace', () => {
    const m = emptyModel();
    drawPolyline(m, [v(0, -0.5, -0.5), v(0, 0.5, -0.5), v(0, 0.5, 0.5), v(0, -0.5, 0.5)], true);
    const profile = faces(m)[0].id;
    drawSegments(m, [[v(0, 0, 0), v(3, 0, 0)], [v(3, 0, 0), v(3, 3, 0)]]);
    const path = Object.values(m.edges).filter((e) => m.vertices[e.a].p[2] === 0 && m.vertices[e.b].p[2] === 0).map((e) => e.id);
    expect(orderPath(m, path)?.ids).toHaveLength(3);
    expect(followMe(m, profile, path)).toBe(true);
    expect(faces(m)).toHaveLength(10);
  });
});
