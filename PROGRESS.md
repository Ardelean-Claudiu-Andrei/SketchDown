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

## ✅ Faza 2 – Desenare 2D
- Model B-rep propriu (`src/model/`): Vertex, Edge, Face cu găuri; serializabil
- Inserare de segmente cu sudarea vârfurilor și spargerea muchiilor atinse/intersectate (`edges.ts`)
- Fețe automate din bucle coplanare închise (`faces.ts`): o linie peste o față o împarte; o formă desenată pe o față devine față nouă + gaură; liniile atârnate nu strică fețele
- Unelte (module separate în `src/tools/`): Linie (L), Dreptunghi (R), Cerc (C), Arc din 2 puncte (A), Poligon
- Inferențe (`src/inference/`): capăt, mijloc, axe R/G/B, paralel/perpendicular (magenta), pe muchie, pe față; etichetă lângă cursor; săgețile ← → ↑ blochează axa
- VCB: tastezi direct (fără click), Enter aplică; `2.5`, `2,5`, `250cm`, `3;2`/`3,2`, `24s` = laturi/segmente
- Desenare prin click-click sau prin tragere
- Undo/redo (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y) printr-un command stack (snapshot per comandă)
- three-mesh-bvh pentru raycasting pe fețe; fețe cu culoare față/spate, muchii negre
- Teste: model (10), forme/VCB/vec (8), inferențe (7), cameră (6) → 31

## ⏭ Urmează – Faza 3: modelare 3D
Select (click / dublu / triplu / fereastră), Push/Pull, Move (+copie Ctrl), Rotate, Scale, Offset, Follow Me, Eraser, Tape Measure, Protractor, Paint Bucket.

## Amânate intenționat
- `manifold-3d` (Faza 7)
- Grupuri/Componente în model (Faza 4)
- Butonul drept e liber, rezervat pentru meniul contextual din Faza 8
- ponytail: căutarea de vârfuri/muchii e O(n) liniară; index spațial dacă modelele devin mari
