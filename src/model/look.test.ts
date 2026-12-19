import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { sunAngles, sunDirection } from '../geometry/sun';
import { sectionPlane, sectionSegments } from './section';
import { appendMesh, emptyMesh } from './mesh';
import { drawPolyline } from './ops';
import { emptyDoc } from './types';

const deg = (r: number) => (r * 180) / Math.PI;

describe('soare', () => {
  it('la solstițiul de vară, la amiază, la 45°N soarele e la ~68° spre sud', () => {
    // amiaza solară la longitudinea 0 ≈ 12:02 UTC pe 21 iunie
    const { elevation, azimuth } = sunAngles(new Date(Date.UTC(2026, 5, 21, 12, 2)), 45, 0);
    expect(deg(elevation)).toBeCloseTo(68.4, 0);
    expect(Math.abs(deg(azimuth))).toBeGreaterThan(175);
  });
  it('dimineața soarele e spre est, noaptea sub orizont', () => {
    const base = { on: true, date: '2026-03-20', utc: 0, lat: 0, lon: 0 };
    const morning = sunDirection({ ...base, minutes: 9 * 60 });
    expect(morning.x).toBeGreaterThan(0.5);
    expect(morning.z).toBeGreaterThan(0);
    expect(sunDirection({ ...base, minutes: 0 }).z).toBeLessThan(0);
  });
});

describe('secțiune', () => {
  it('planul orizontal la mijlocul unui pătrat vertical îl taie într-un segment', () => {
    const plane = sectionPlane({ id: 1, p: [0, 0, 0.5], n: [0, 0, -1] });
    // pătrat vertical 1×1 în planul XZ, 2 triunghiuri
    const pos = [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1];
    const seg = sectionSegments(pos, plane);
    expect(seg.length).toBe(12); // un segment pe fiecare triunghi
    for (let i = 2; i < seg.length; i += 3) expect(seg[i]).toBeCloseTo(0.5);
    expect(plane.distanceToPoint(new Vector3(0, 0, 0))).toBeGreaterThan(0); // partea de jos e păstrată
  });
});

describe('materiale', () => {
  it('fața texturată primește UV-uri în metri / dimensiunea plăcii și culoare albă', () => {
    const d = emptyDoc(), m = d.root;
    d.materials[50] = { id: 50, name: 'Gresie', color: '#888888', texture: 'data:x', size: [0.5, 0.5] };
    drawPolyline(m, [new Vector3(0, 0, 0), new Vector3(1, 0, 0), new Vector3(1, 1, 0), new Vector3(0, 1, 0)], true);
    Object.values(m.faces)[0].material = 50;
    const out = appendMesh(emptyMesh(), m, { doc: d });
    expect(out.mats).toEqual([50, 50]);
    expect(Math.max(...out.uvs.map(Math.abs))).toBeCloseTo(2); // 1 m / 0,5 m = 2 repetări
    expect(out.colors.every((c) => c === 1)).toBe(true);
  });
});
