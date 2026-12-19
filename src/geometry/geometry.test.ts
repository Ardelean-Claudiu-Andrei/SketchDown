import { describe, expect, it } from 'vitest';
import { Ray, Vector3 } from 'three';
import { arcPoints, ngon, rectCorners } from './shapes';
import { parseAngle, parseArray, parseLength, parseNumber, parseVcb } from './vcb';
import { closestOnLineToRay, segmentIntersection } from './vec';

const Z = new Vector3(0, 0, 1);

describe('forme', () => {
  it('dreptunghi', () => {
    const c = rectCorners(new Vector3(), new Vector3(1, 0, 0), new Vector3(0, 1, 0), 3, 2);
    expect(c[2].toArray()).toEqual([3, 2, 0]);
  });

  it('ngon: n vârfuri pe cerc', () => {
    const p = ngon(new Vector3(), new Vector3(2, 0, 0), Z, 6);
    expect(p).toHaveLength(6);
    for (const q of p) expect(q.length()).toBeCloseTo(2);
  });

  it('arc: capete exacte, vârf la săgeată, puncte pe cerc', () => {
    const p0 = new Vector3(-1, 0, 0), p1 = new Vector3(1, 0, 0);
    const pts = arcPoints(p0, p1, 0.5, Z, 8);
    expect(pts[0].equals(p0) && pts[8].equals(p1)).toBe(true);
    expect(Math.abs(pts[4].y)).toBeCloseTo(0.5);
    const r = (1 + 0.25) / 1, c = new Vector3(0, Math.sign(pts[4].y) * (0.5 - r), 0);
    for (const q of pts) expect(q.distanceTo(c)).toBeCloseTo(r);
  });

  it('semicerc când săgeata = jumătate din coardă', () => {
    const pts = arcPoints(new Vector3(-1, 0, 0), new Vector3(1, 0, 0), -1, Z, 4);
    expect(pts[2].distanceTo(new Vector3(0, Math.sign(pts[2].y), 0))).toBeCloseTo(0);
  });
});

describe('VCB', () => {
  it('lungimi cu unități și virgulă zecimală', () => {
    expect(parseLength('2.5')).toBe(2.5);
    expect(parseLength('2,5')).toBe(2.5);
    expect(parseLength('250cm')).toBeCloseTo(2.5);
    expect(parseLength('40 mm')).toBeCloseTo(0.04);
    expect(parseLength('abc')).toBeNull();
  });

  it('două valori, segmente', () => {
    expect(parseVcb('3;2,5', 2)).toEqual({ kind: 'values', values: [3, 2.5] });
    expect(parseVcb('3,2', 2)).toEqual({ kind: 'values', values: [3, 2] });
    expect(parseVcb('24s', 1)).toEqual({ kind: 'segments', n: 24 });
    expect(parseVcb('3', 2)).toBeNull();
  });

  it('unghiuri, factori, matrice de copii', () => {
    expect(parseAngle('90')).toBeCloseTo(Math.PI / 2);
    expect(parseAngle('-22,5°')).toBeCloseTo(-Math.PI / 8);
    expect(parseNumber('1,5')).toBe(1.5);
    expect(parseArray('5x')).toEqual({ mode: 'mul', n: 5 });
    expect(parseArray('*3')).toEqual({ mode: 'mul', n: 3 });
    expect(parseArray('/4')).toEqual({ mode: 'div', n: 4 });
    expect(parseArray('4')).toBeNull();
  });
});

describe('vec', () => {
  it('cel mai apropiat punct de rază pe o dreaptă', () => {
    const ray = new Ray(new Vector3(3, 1, 10), new Vector3(0, 0, -1));
    expect(closestOnLineToRay(new Vector3(), new Vector3(1, 0, 0), ray)).toBeCloseTo(3);
  });

  it('intersecția segmentelor, fără capete', () => {
    const x = segmentIntersection(new Vector3(-1, 0, 0), new Vector3(1, 0, 0), new Vector3(0, -1, 0), new Vector3(0, 1, 0), 1e-5);
    expect(x?.p.length()).toBeCloseTo(0);
    expect(segmentIntersection(new Vector3(0, 0, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 0), new Vector3(0, 1, 0), 1e-5)).toBeNull();
  });
});
