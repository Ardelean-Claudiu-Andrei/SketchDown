import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { defUsers, explode, instanceBox, makeGroup, makeUnique, resolve, snapModel } from './doc';
import { appendMesh, emptyMesh } from './mesh';
import { drawPolyline } from './ops';
import { pushPull } from './pushpull';
import { copySelection, transformSelection, sel } from './topology';
import { emptyDoc, type Doc, type Model } from './types';

const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const count = (m: Model) => [Object.keys(m.vertices).length, Object.keys(m.edges).length, Object.keys(m.faces).length];
const all = (m: Model) => sel({ edges: Object.keys(m.edges).map(Number), faces: Object.keys(m.faces).map(Number) });

function boxDoc(): Doc {
  const d = emptyDoc(), m = d.root;
  drawPolyline(m, [v(0, 0), v(2, 0), v(2, 2), v(0, 2)], true);
  pushPull(m, Number(Object.keys(m.faces)[0]), 1);
  return d;
}

describe('grupuri și componente', () => {
  it('gruparea izolează geometria într-o definiție', () => {
    const d = boxDoc();
    const id = makeGroup(d, d.root, all(d.root), 'group', 'Grup')!;
    expect(count(d.root)).toEqual([0, 0, 0]);
    expect(count(d.defs[d.root.instances[id].def].ents)).toEqual([8, 12, 6]);
  });

  it('o față selectată singură își lasă muchiile partajate în afară', () => {
    const d = emptyDoc(), m = d.root;
    drawPolyline(m, [v(0, 0), v(4, 0), v(4, 2), v(0, 2)], true);
    drawPolyline(m, [v(2, 0), v(2, 2)], false); // două fețe vecine
    const f = Number(Object.keys(m.faces)[0]);
    makeGroup(d, m, sel({ faces: [f] }), 'group', 'G');
    expect(Object.keys(m.faces)).toHaveLength(1);
    expect(Object.keys(m.edges)).toHaveLength(7); // muchiile rămân, fața rămasă e întreagă
  });

  it('copiile de componentă partajează definiția; editarea se propagă', () => {
    const d = boxDoc();
    const id = makeGroup(d, d.root, all(d.root), 'component', 'Cutie')!;
    const c = copySelection(d.root, sel({ instances: [id] }));
    transformSelection(d.root, c, new Matrix4().makeTranslation(5, 0, 0));
    const def = d.root.instances[id].def;
    expect(d.root.instances[c.instances[0]].def).toBe(def);
    expect(defUsers(d, def)).toBe(2);
    // editare în context: mutăm un vârf al definiției → ambele instanțe o văd
    const out = appendMesh(emptyMesh(), d.root, { doc: d });
    expect(out.positions.length / 9).toBe(24); // 2 × 12 triunghiuri
    expect(Math.max(...out.positions.filter((_, i) => i % 3 === 0))).toBeCloseTo(7);
  });

  it('makeUnique dă instanței o definiție proprie', () => {
    const d = boxDoc();
    const id = makeGroup(d, d.root, all(d.root), 'group', 'G')!;
    copySelection(d.root, sel({ instances: [id] }));
    expect(makeUnique(d, d.root, id)).toBe(true);
    expect(defUsers(d, d.root.instances[id].def)).toBe(1);
    expect(makeUnique(d, d.root, id)).toBe(false);
  });

  it('explodarea aduce geometria transformată înapoi', () => {
    const d = boxDoc();
    const id = makeGroup(d, d.root, all(d.root), 'group', 'G')!;
    transformSelection(d.root, sel({ instances: [id] }), new Matrix4().makeTranslation(0, 0, 3));
    explode(d, d.root, id);
    expect(count(d.root)).toEqual([8, 12, 6]);
    expect(Math.min(...Object.values(d.root.vertices).map((x) => x.p[2]))).toBeCloseTo(3);
    expect(Object.keys(d.defs)).toHaveLength(0);
  });

  it('contextul activ, cutia instanței și modelul de inferență', () => {
    const d = boxDoc();
    const id = makeGroup(d, d.root, all(d.root), 'group', 'G')!;
    transformSelection(d.root, sel({ instances: [id] }), new Matrix4().makeTranslation(1, 0, 0));
    const r = resolve(d, [id, 999]);
    expect(r.depth).toBe(1);
    expect(r.matrix.elements[12]).toBe(1);
    expect(instanceBox(d, d.root.instances[id]).max.x).toBeCloseTo(3);
    expect(count(snapModel(d, d.root))).toEqual([8, 12, 0]);
  });
});
