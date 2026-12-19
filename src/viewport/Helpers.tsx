import { useMemo } from 'react';
import { BufferGeometry, GridHelper, Line, LineBasicMaterial, LineDashedMaterial, Vector3 } from 'three';

const AXIS_COLORS = [0xd23b3b, 0x2f9a46, 0x3b6fd2]; // X roșu, Y verde, Z albastru
const L = 1000;

// Axe (pozitiv plin, negativ punctat) și grilă pe planul solului (XY).
export function Helpers() {
  const objects = useMemo(() => {
    const out: (Line | GridHelper)[] = [];
    const dirs = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
    dirs.forEach((d, i) => {
      out.push(new Line(new BufferGeometry().setFromPoints([new Vector3(), d.clone().multiplyScalar(L)]), new LineBasicMaterial({ color: AXIS_COLORS[i] })));
      const neg = new Line(new BufferGeometry().setFromPoints([new Vector3(), d.clone().multiplyScalar(-L)]),
        new LineDashedMaterial({ color: AXIS_COLORS[i], dashSize: 0.3, gapSize: 0.2 }));
      neg.computeLineDistances();
      out.push(neg);
    });
    const grid = new GridHelper(200, 200, 0xd2ccc0, 0xe0dbd1);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -0.001;
    out.push(grid);
    return out;
  }, []);
  return (
    <>
      {objects.map((o) => (
        <primitive key={o.uuid} object={o} />
      ))}
    </>
  );
}
