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

## ✅ Faza 3 – Modelare 3D
- **Select** (Spațiu): click, dublu click (+ vecini), triplu click (tot ce e conectat), fereastră stânga→dreapta / crossing dreapta→stânga; Shift comută, Ctrl/Alt adaugă, Ctrl+Shift scade; Ctrl/Cmd+A; Delete șterge
- **Eraser** (E): click/tragere peste muchii și ghidaje; fețele coplanare vecine se unesc (`deleteEdges`)
- **Push/Pull** (P): fața liberă devine solid; capacul unei cutii alunecă; pe un solid → excrescență sau buzunar; aliniere la înălțimea altor puncte; dublu click repetă distanța
- **Move** (M): Ctrl/Alt = copie; după copie `5x` / `*5` / `/5` = matrice; sudare la contact
- **Rotate** (Q): raportor pe fața de sub cursor (săgețile aleg axa), pas de 15°, unghi tastat, copii + matrice
- **Scale** (S): mânere pe cutia de încadrare (colț uniform, muchie 2 axe, față 1 axă), Ctrl/Alt față de centru, factor tastat (−1 = oglindire)
- **Offset** (F), **Follow Me** (drum = muchii sau față selectate), **Tape Measure** (T: ghidaje paralele / puncte ghid, redimensionarea modelului), **Protractor** (ghidaj la unghi), **Paint Bucket** (B: paletă + color picker, Alt = pipetă)
- Previzualizare live: uneltele calculează pe o copie a modelului; commit la click
- Ghidaje (geometrie de construcție) în model, cu inferențe pe ele
- Teste noi: push/pull, ștergere cu lipire, transformări/oglindire, copiere + sudare, offset, follow me, parsere VCB → 43 în total

## ✅ Faza 4 – Organizare
- Document ierarhic (`model/doc.ts`): definiții (grup / componentă), instanțe cu matrice, tag-uri, scene
- **Grupează** / **Componentă (G)** / **Explodează** în bara de sus; o față selectată singură își lasă muchiile partajate în afară
- **Editare în context**: dublu click pe grup/componentă; restul modelului estompat; bară „Editezi: Model › …”; click în gol sau ✕ = ieșire
- Copiile (Mută + Ctrl/Alt) împart definiția: editarea unei componente se propagă la toate instanțele; un grup copiat devine unic la editare
- Unelte pe instanțe: selecție (click, fereastră, crossing), mutare/rotire/scalare/copiere, radieră, vopsea (fețele fără culoare moștenesc culoarea instanței), Delete
- Inferențe pe muchiile/fețele grupurilor (capăt, mijloc, pe față) din contextul activ
- **Outliner**: arbore, click selectează (deschide contextul părinte), dublu click redenumește
- **Tag-uri**: adaugă / redenumește / șterge, vizibilitate, atribuire pe instanțele selectate (geometria rămâne „Fără tag”, ca în practica SketchUp)
- **Scene**: salvează / actualizează / șterge / redenumește; restaurarea readuce camera (inclusiv proiecția) și vizibilitatea tag-urilor
- Teste noi: grupare, muchii partajate, propagare componentă, make unique, explodare, context/cutie/inferențe → 49 în total

## ✅ Faza 5 – Materiale și aspect
- Materiale în document (culoare + textură opțională cu dimensiunea plăcii în metri); fețele și instanțele au `material`
- Panoul **Materiale**: „În model” (editare nume, culoare, textură, dimensiune placă, ștergere), **Bibliotecă** (culori + texturi procedurale: cărămidă, parchet, gresie, beton, iarbă), **încărcare imagine** ca textură
- Găleata (B) aplică materialul ales; Alt+click îl preia; „Implicit” îl scoate
- Texturile se proiectează în planul feței, în coordonatele definiției (se mișcă împreună cu grupul)
- Panoul **Aspect**: stiluri Umbrit / Wireframe / Linii ascunse; **umbre** cu oră, dată, fus orar, latitudine/longitudine (axa verde = nord, formule NOAA)
- **Plan de secțiune** (⊟): click pe față, deplasare, click sau distanță tastată; tăiere prin clipping, linie neagră de tăietură, contur portocaliu; listă cu activ / inversare / ștergere, afișarea planurilor on/off
- Teste noi: poziția soarelui, segmentele de tăietură, UV-urile materialelor → 53 în total

## ⏭ Urmează – Faza 6: import/export
Salvare/încărcare JSON, export OBJ / STL / GLTF / PNG, import OBJ / GLTF / STL.

## Amânate intenționat
- `manifold-3d` (Faza 7)
- Butonul drept e liber, rezervat pentru meniul contextual din Faza 8
- ponytail: căutarea de vârfuri/muchii e O(n) liniară; index spațial dacă modelele devin mari
- ponytail: tag-urile se pun doar pe instanțe; „Make Unique” pentru componente și browserul de componente (plasare din listă) vin cu meniurile contextuale din Faza 8
- ponytail: planurile de secțiune sunt globale (nu per context) și nu se mută cu Move; se repoziționează ștergând și plasând din nou. Geometria tăiată încă aruncă umbră
- ponytail: texturile încărcate sunt păstrate ca data URL întregi (fără redimensionare)
- ponytail: Move/Scale pot îndoi fețele mutate parțial (nu le triangulăm ca în aplicațiile mature); Push/Pull nu taie complet prin solide (găuri traversante)
