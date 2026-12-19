import { describe, expect, it } from 'vitest';
import { Ray, Vector3 } from 'three';
import { drawSegments } from '../model/ops';
import { emptyModel } from '../model/types';
import { infer, type InferInput } from './infer';

// „cameră” de sus: 100 px / m, raza coboară vertical din punctul de sub mouse
const at = (x: number, y: number, extra: Partial<InferInput> = {}) => infer({
  model: emptyModel(),
  mouse: { x, y },
  ray: new Ray(new Vector3(x / 100, -y / 100, 50), new Vector3(0, 0, -1)),
  toScreen: (p) => ({ x: p.x * 100, y: -p.y * 100 }),
  ...extra,
});

describe('inferențe', () => {
  const model = emptyModel();
  drawSegments(model, [[new Vector3(0, 2, 0), new Vector3(4, 2, 0)]]);

  it('capăt', () => expect(at(395, -203, { model })?.kind).toBe('endpoint'));
  it('mijloc', () => expect(at(203, -198, { model })?.kind).toBe('midpoint'));

  it('pe muchie', () => {
    const r = at(150, -203, { model });
    expect(r?.kind).toBe('onEdge');
    expect(r?.p.y).toBeCloseTo(2);
  });

  it('axa roșie din punctul anterior', () => {
    const r = at(300, 5, { from: new Vector3() });
    expect(r?.label).toBe('Pe axa roșie');
    expect(r?.p.toArray().map((x) => +x.toFixed(6))).toEqual([3, 0, 0]);
  });

  it('paralel cu o muchie de referință', () => {
    const m = emptyModel();
    drawSegments(m, [[new Vector3(0, 0, 0), new Vector3(1, 1, 0)]]);
    const id = +Object.keys(m.edges)[0];
    const r = at(302, -198, { model: m, from: new Vector3(1, 0, 0), refEdges: [id] });
    expect(r?.kind).toBe('parallel');
  });

  it('liber → pe sol', () => {
    const r = at(123, -77);
    expect(r?.kind).toBe('free');
    expect(r?.p.z).toBeCloseTo(0);
  });

  it('direcție blocată', () => {
    const r = at(120, -340, { from: new Vector3(), lock: new Vector3(0, 1, 0) });
    expect(r?.p.x).toBeCloseTo(0);
    expect(r?.p.y).toBeCloseTo(3.4);
  });
});
