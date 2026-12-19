# SketchDown — progres

Aplicație web de modelare 3D (React + three.js), rulează local. Nume, interfață și culori proprii; fluxul de lucru urmează convențiile clasice de modelare (axe RGB, Z în sus, scurtături pe o literă).

Pornire: `npm run dev` → http://localhost:5180 · Teste: `npm test` · Lint: `npm run lint` · Build: `npm run build`

## ✅ Faza 1 – Viewport și navigare
- Vite + React 18 + TS + @react-three/fiber + Zustand + Tailwind v4
- Orbită (rotița apăsată), Pan (Shift + rotița), Zoom (scroll, spre cursor)
- Unelte cu butonul stâng: Orbită (O), Deplasare (H), Zoom (Z); Zoom Extents (Shift+Z)
- Vederi standard: Sus, Față, Dreapta, Izo
- Proiecție Perspectivă / Paralelă, cu păstrarea încadrării la comutare
- Axe X/Y/Z (roșu/verde/albastru, negativul punctat), grilă pe sol
- Bara de unelte, bara de sus, bara de status cu indicații
- Randare la cerere (`frameloop="demand"`), pentru consum mic de baterie
- Teste: `src/geometry/camera.test.ts` (încadrare, echivalența zoom ortho ↔ distanță, direcții de vedere)

## ⏭ Urmează – Faza 2: desenare 2D
Line, Rectangle, Circle, Arc, Polygon · motor de inferență · VCB · fețe automate din muchii închise · spargerea muchiilor care se intersectează.
Tot atunci: modelul B-rep (Vertex/Edge/Face), command stack (undo/redo), three-mesh-bvh.

## Amânate intenționat
- `three-mesh-bvh` (Faza 2, odată cu raycasting-ul pe model), `manifold-3d` (Faza 7)
- Undo/redo: apare în Faza 2, odată cu primele acțiuni care modifică modelul
- Butonul drept e liber, rezervat pentru meniul contextual din Faza 8
