import { useEffect, useMemo } from 'react';
import { BufferGeometry, Line, LineBasicMaterial, Points, PointsMaterial } from 'three';
import { useApp } from '../store/app';

// Liniile provizorii ale uneltei + marcajul inferenței (desenate peste tot, fără test de adâncime).
export function Preview() {
  const preview = useApp((s) => s.preview);
  const objs = useMemo(() => {
    const out: (Line | Points)[] = preview.lines.map((l) => {
      const o = new Line(new BufferGeometry().setFromPoints(l.pts), new LineBasicMaterial({ color: l.color, depthTest: false }));
      o.renderOrder = 10;
      return o;
    });
    if (preview.marker) {
      const pt = new Points(new BufferGeometry().setFromPoints([preview.marker.p]),
        new PointsMaterial({ color: preview.marker.color, size: 10, sizeAttenuation: false, depthTest: false }));
      pt.renderOrder = 11;
      out.push(pt);
    }
    return out;
  }, [preview]);

  useEffect(() => () => objs.forEach((o) => { o.geometry.dispose(); (o.material as LineBasicMaterial).dispose(); }), [objs]);

  return <>{objs.map((o) => <primitive key={o.uuid} object={o} />)}</>;
}

export function InferLabel() {
  const label = useApp((s) => s.preview.label);
  if (!label) return null;
  return (
    <div className="absolute pointer-events-none px-1.5 py-0.5 rounded bg-panel border border-line text-[11px] shadow-sm"
      style={{ left: label.x, top: label.y }}>
      {label.text}
    </div>
  );
}
