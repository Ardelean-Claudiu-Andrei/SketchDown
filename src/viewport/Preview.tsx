import { useEffect, useMemo } from 'react';
import { BufferGeometry, Group, Line, LineBasicMaterial, LineDashedMaterial, Points, PointsMaterial } from 'three';
import { resolve } from '../model/doc';
import { useModel } from '../store/model';
import { useApp } from '../store/app';

// Liniile provizorii ale uneltei, mânerele și marcajul inferenței (desenate peste tot, fără test de adâncime).
// Sunt în coordonatele containerului activ → grupul primește transformarea contextului.
export function Preview() {
  const preview = useApp((s) => s.preview);
  const doc = useModel((s) => s.doc);
  const path = useModel((s) => s.path);
  const group = useMemo(() => {
    const g = new Group();
    g.matrixAutoUpdate = false;
    g.matrix.copy(resolve(doc, path).matrix);
    return g;
  }, [doc, path]);
  const objs = useMemo(() => {
    const out: (Line | Points)[] = preview.lines.map((l) => {
      const mat = l.dashed
        ? new LineDashedMaterial({ color: l.color, depthTest: false, dashSize: 0.15, gapSize: 0.1 })
        : new LineBasicMaterial({ color: l.color, depthTest: false });
      const o = new Line(new BufferGeometry().setFromPoints(l.pts), mat);
      if (l.dashed) o.computeLineDistances();
      o.renderOrder = 10;
      return o;
    });
    for (const [pts, size] of [[preview.points ?? [], 9], [preview.marker ? [preview.marker] : [], 10]] as const)
      for (const p of pts) {
        const o = new Points(new BufferGeometry().setFromPoints([p.p]), new PointsMaterial({ color: p.color, size, sizeAttenuation: false, depthTest: false }));
        o.renderOrder = 11;
        out.push(o);
      }
    return out;
  }, [preview]);

  useEffect(() => () => objs.forEach((o) => { o.geometry.dispose(); (o.material as LineBasicMaterial).dispose(); }), [objs]);

  return <primitive object={group}>{objs.map((o) => <primitive key={o.uuid} object={o} />)}</primitive>;
}

export function InferLabel() {
  const label = useApp((s) => s.preview.label);
  const rect = useApp((s) => s.preview.rect);
  return (
    <>
      {rect && (
        <div className={`absolute pointer-events-none border border-accent ${rect.crossing ? 'border-dashed bg-accent/5' : 'bg-accent/10'}`}
          style={{ left: Math.min(rect.x0, rect.x1), top: Math.min(rect.y0, rect.y1), width: Math.abs(rect.x1 - rect.x0), height: Math.abs(rect.y1 - rect.y0) }} />
      )}
      {label && (
        <div className="absolute pointer-events-none px-1.5 py-0.5 rounded bg-panel border border-line text-[11px] shadow-sm" style={{ left: label.x, top: label.y }}>
          {label.text}
        </div>
      )}
    </>
  );
}
