import { describe, expect, it } from 'vitest';
import { fitDistance, orthoFitZoom, orthoZoom, perspDistance, UP, viewDir } from './camera';

describe('camera', () => {
  it('fitDistance: fov 90°, aspect 1, r=1 → √2', () => {
    expect(fitDistance(1, 90, 1)).toBeCloseTo(Math.SQRT2);
  });

  it('fitDistance folosește latura îngustă (portret)', () => {
    expect(fitDistance(1, 90, 0.5)).toBeGreaterThan(fitDistance(1, 90, 1));
    expect(fitDistance(1, 90, 2)).toBeCloseTo(fitDistance(1, 90, 1));
  });

  it('orthoZoom și perspDistance sunt inverse', () => {
    const z = orthoZoom(17, 35, 800);
    expect(perspDistance(z, 35, 800)).toBeCloseTo(17);
  });

  it('orthoZoom: la fov 90° și d=1, înălțimea vizibilă e 2 → zoom = h/2', () => {
    expect(orthoZoom(1, 90, 800)).toBeCloseTo(400);
  });

  it('orthoFitZoom încadrează diametrul în latura mică', () => {
    expect(orthoFitZoom(5, 1000, 600)).toBe(60);
  });

  it('direcțiile de vedere sunt unitare, iar Top nu e exact pe axa sus', () => {
    for (const v of ['top', 'front', 'right', 'iso'] as const) expect(viewDir(v).length()).toBeCloseTo(1);
    expect(viewDir('top').dot(UP)).toBeLessThan(1);
    expect(viewDir('top').dot(UP)).toBeGreaterThan(0.9999);
  });
});
