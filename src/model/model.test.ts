import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { drawPolyline, drawSegments } from './ops';
import { stripSpikes } from './faces';
import { buildMeshData } from './mesh';
import { emptyModel, type Model } from './types';

const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const count = (m: Model) => [Object.keys(m.vertices).length, Object.keys(m.edges).length, Object.keys(m.faces).length];
const square = (m: Model, x0: number, y0: number, s: number) => drawPolyline(m, [v(x0, y0), v(x0 + s, y0), v(x0 + s, y0 + s), v(x0, y0 + s)], true);

describe('model B-rep', () => {
  it('pătrat închis → o față', () => {
    const m = emptyModel();
    square(m, 0, 0, 2);
    expect(count(m)).toEqual([4, 4, 1]);
    expect(Object.values(m.faces)[0].normal).toEqual([0, 0, 1]);
  });

  it('polilinie deschisă → fără față', () => {
    const m = emptyModel();
    drawPolyline(m, [v(0, 0), v(1, 0), v(1, 1)]);
    expect(count(m)).toEqual([3, 2, 0]);
  });

  it('segment dublat nu dublează muchia', () => {
    const m = emptyModel();
    drawSegments(m, [[v(0, 0), v(1, 0)], [v(1, 0), v(0, 0)]]);
    expect(count(m)).toEqual([2, 1, 0]);
  });

  it('linii care se intersectează se sparg (X)', () => {
    const m = emptyModel();
    drawSegments(m, [[v(-1, 0), v(1, 0)], [v(0, -1), v(0, 1)]]);
    expect(count(m)).toEqual([5, 4, 0]);
  });

  it('linie care traversează o față o împarte în două', () => {
    const m = emptyModel();
    square(m, 0, 0, 2);
    drawSegments(m, [[v(1, -1), v(1, 3)]]);
    expect(count(m)).toEqual([8, 9, 2]);
  });

  it('diagonală între colțuri → două triunghiuri', () => {
    const m = emptyModel();
    square(m, 0, 0, 2);
    drawSegments(m, [[v(0, 0), v(2, 2)]]);
    expect(count(m)).toEqual([4, 5, 2]);
  });

  it('dreptunghi desenat pe o față → față nouă + gaură în cea veche', () => {
    const m = emptyModel();
    square(m, 0, 0, 4);
    square(m, 1, 1, 1);
    const faces = Object.values(m.faces);
    expect(faces).toHaveLength(2);
    expect(faces.map((f) => f.holes.length).sort()).toEqual([0, 1]);
    // aria triunghiurilor: 16 − 1 (cu gaură) + 1 (interior)
    const d = buildMeshData(m);
    let area = 0;
    for (let i = 0; i < d.positions.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((o) => new Vector3(d.positions[i + o], d.positions[i + o + 1], d.positions[i + o + 2]));
      area += b.sub(a).cross(c.sub(a)).length() / 2;
    }
    expect(area).toBeCloseTo(16);
  });

  it('linie atârnată în interiorul feței nu o strică', () => {
    const m = emptyModel();
    square(m, 0, 0, 4);
    drawSegments(m, [[v(0, 2), v(2, 2)]]);
    expect(count(m)[2]).toBe(1);
  });

  it('triunghi vertical → față cu normală orizontală', () => {
    const m = emptyModel();
    drawPolyline(m, [v(0, 0, 0), v(2, 0, 0), v(1, 0, 2)], true);
    const n = Object.values(m.faces)[0].normal;
    expect(Math.abs(n[1])).toBeCloseTo(1);
  });

  it('stripSpikes elimină întoarcerile', () => {
    expect(stripSpikes([1, 2, 3, 2, 4])).toEqual([1, 2, 4]);
    expect(stripSpikes([1, 2, 3, 4])).toEqual([1, 2, 3, 4]);
  });
});
