import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Box3, MOUSE, OrthographicCamera, PerspectiveCamera, Sphere, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FOV, fitDistance, orthoFitZoom, orthoZoom, perspDistance, UP, viewDir, type ViewName } from '../geometry/camera';
import { T } from '../geometry/vec';
import type { CamState } from '../model/types';
import { isNav, useApp } from '../store/app';

const EMPTY_BOX = new Box3(new Vector3(-5, -5, 0), new Vector3(5, 5, 3));
type Cam = PerspectiveCamera | OrthographicCamera;

function applyCam(c: OrbitControls, s: CamState) {
  c.target.set(...s.target);
  c.object.position.set(...s.pos);
  if (c.object instanceof OrthographicCamera) { c.object.zoom = s.zoom; c.object.updateProjectionMatrix(); }
  c.update();
}

// ponytail: camere la nivel de modul — există un singur viewport
const cams = (() => {
  const p = new PerspectiveCamera(FOV, 1, 0.05, 5000);
  p.position.set(14, -18, 11);
  const o = new OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  p.up.copy(UP);
  o.up.copy(UP);
  return { p, o };
})();

// Două camere (perspectivă / paralelă) + OrbitControls creat imperativ, ca să păstrăm
// ținta și poza camerei la comutarea proiecției.
export function CameraRig() {
  const { set, get, gl, invalidate } = useThree();
  const projection = useApp((s) => s.projection);
  const tool = useApp((s) => s.tool);
  const setViewApi = useApp((s) => s.setViewApi);
  const ctl = useRef<OrbitControls | null>(null);
  const pending = useRef<CamState | null>(null); // camera unei scene cu altă proiecție, aplicată după comutare

  useEffect(() => {
    const { width, height } = get().size;
    const cam = projection === 'perspective' ? cams.p : cams.o;
    const prev = ctl.current;
    const target = prev ? prev.target.clone() : new Vector3(0, 0, 1);
    if (prev && prev.object !== cam) {
      const from = prev.object;
      const dir = from.position.clone().sub(target).normalize();
      const d = cam === cams.o ? from.position.distanceTo(target) : perspDistance(cams.o.zoom, FOV, height);
      if (cam === cams.o) cams.o.zoom = orthoZoom(d, FOV, height);
      cam.position.copy(target).addScaledVector(dir, d);
    }
    cams.p.aspect = width / height;
    Object.assign(cams.o, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
    cam.updateProjectionMatrix();
    set({ camera: cam });

    const c = new OrbitControls(cam, gl.domElement);
    c.target.copy(target);
    c.zoomToCursor = true;
    c.screenSpacePanning = true;
    c.addEventListener('change', () => invalidate());
    c.update();
    ctl.current = c;
    if (pending.current) { applyCam(c, pending.current); pending.current = null; }
    invalidate();
    return () => c.dispose();
  }, [projection, get, set, gl, invalidate]);

  // butonul stâng depinde de unealtă; mijlocul = orbită (Shift+mijloc = pan, din OrbitControls)
  useEffect(() => {
    const left = isNav(tool) ? { orbit: MOUSE.ROTATE, pan: MOUSE.PAN, zoom: MOUSE.DOLLY }[tool] : null;
    if (ctl.current) ctl.current.mouseButtons = { LEFT: left, MIDDLE: MOUSE.ROTATE, RIGHT: null };
  }, [tool, projection]);

  useEffect(() => {
    const setView = (v: ViewName) => {
      const c = ctl.current!;
      const cam = c.object;
      const d = cam.position.distanceTo(c.target);
      cam.position.copy(c.target).addScaledVector(viewDir(v), d);
      c.update();
    };
    const zoomExtents = () => {
      const c = ctl.current!;
      const cam = c.object as Cam;
      const { size, scene } = get();
      const model = scene.getObjectByName('model');
      const box = model ? new Box3().setFromObject(model) : new Box3();
      const { center, radius } = (box.isEmpty() ? EMPTY_BOX : box).getBoundingSphere(new Sphere());
      const r = Math.max(radius, 0.1) * 1.05;
      const dir = cam.position.clone().sub(c.target).normalize();
      c.target.copy(center);
      if (cam instanceof PerspectiveCamera) {
        cam.position.copy(center).addScaledVector(dir, fitDistance(r, FOV, size.width / size.height));
      } else {
        cam.zoom = orthoFitZoom(r, size.width, size.height);
        cam.position.copy(center).addScaledVector(dir, Math.max(r * 4, 50));
        cam.updateProjectionMatrix();
      }
      c.update();
    };
    const getCamera = (): CamState => {
      const c = ctl.current!;
      return { pos: T(c.object.position), target: T(c.target), projection: useApp.getState().projection, zoom: cams.o.zoom };
    };
    const setCamera = (s: CamState) => {
      const app = useApp.getState();
      if (app.projection === s.projection) return applyCam(ctl.current!, s);
      pending.current = s;
      app.toggleProjection();
    };
    setViewApi({ setView, zoomExtents, getCamera, setCamera });
  }, [get, setViewApi]);

  return null;
}
