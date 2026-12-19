import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Raycaster, Vector2, Vector3 } from 'three';
import { infer, type Inference } from '../inference/infer';
import { deleteEdges, deleteFaces, EMPTY_SEL } from '../model/topology';
import type { Id } from '../model/types';
import { EMPTY_PREVIEW, isNav, useApp } from '../store/app';
import { useModel } from '../store/model';
import { TOOL_MODULES } from '../tools';
import type { ToolCtx } from '../tools/types';
import { KEYS } from '../ui/tools';
import { pickAt } from './pick';
import { pickFace } from './registry';

const ARROWS: Record<string, Vector3> = { ArrowRight: new Vector3(1, 0, 0), ArrowLeft: new Vector3(0, 1, 0), ArrowUp: new Vector3(0, 0, 1) };
const VCB_START = /^[0-9.,\-*/]$/;

// Leagă mouse-ul și tastatura de unealta activă; publică preview-ul și VCB-ul în store.
export function ToolController() {
  const { gl, get, invalidate } = useThree();

  useEffect(() => {
    const el = gl.domElement, raycaster = new Raycaster();
    let last: PointerEvent | null = null, downAt: { x: number; y: number } | null = null, dragged = false;
    let clicks = 0, prevDown = { x: -99, y: -99, t: 0 };
    let lastInf: Inference | null = null, hoverEdge: Id | undefined;
    const active = () => { const t = useApp.getState().tool; return isNav(t) ? null : TOOL_MODULES[t]; };
    const models = () => useModel.getState();

    const ctxFor = (e: PointerEvent): ToolCtx => {
      const { camera } = get(), r = el.getBoundingClientRect();
      const mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      camera.updateMatrixWorld();
      raycaster.setFromCamera(new Vector2((mouse.x / r.width) * 2 - 1, -(mouse.y / r.height) * 2 + 1), camera);
      const ray = raycaster.ray.clone();
      const toScreen = (p: Vector3) => {
        const q = p.clone().project(camera);
        return Math.abs(q.z) > 1 ? { x: 1e9, y: 1e9 } : { x: ((q.x + 1) / 2) * r.width, y: ((1 - q.y) / 2) * r.height };
      };
      return {
        mouse, ray, toScreen, dragged, clicks,
        model: () => models().model,
        commit: (fn) => models().commit(fn),
        preview: (fn) => models().setPreview(fn),
        undo: () => models().undo(),
        selection: () => useApp.getState().selection,
        setSelection: (s) => useApp.getState().setSelection(s),
        pick: () => { raycaster.ray.copy(ray); return pickAt(models().model, raycaster, mouse, toScreen); },
        infer(opts = {}) {
          const model = models().model;
          raycaster.ray.copy(ray);
          const res = infer({
            model, ray, mouse, toScreen, hitFace: () => pickFace(raycaster, model),
            from: opts.from, plane: opts.plane, planeOnly: opts.planeOnly,
            refEdges: [...(opts.refEdges ?? []), ...(hoverEdge !== undefined ? [hoverEdge] : [])],
            lock: opts.from && !opts.noLock ? useApp.getState().lock : null,
          });
          if (res?.edgeId !== undefined && (res.kind === 'onEdge' || res.kind === 'midpoint')) hoverEdge = res.edgeId;
          lastInf = res;
          return res;
        },
      };
    };

    const publish = (e: PointerEvent | null) => {
      const t = active(), app = useApp.getState();
      if (!t) return;
      const view = t.preview(), r = el.getBoundingClientRect();
      const show = lastInf && lastInf.kind !== 'free';
      app.setPreview({
        lines: view.lines,
        points: view.points,
        rect: view.rect,
        marker: show ? { p: lastInf!.p, color: lastInf!.color } : undefined,
        label: show && e && lastInf!.label ? { text: lastInf!.label, x: e.clientX - r.left + 16, y: e.clientY - r.top + 16 } : undefined,
      });
      app.setVcb(view.label ?? t.vcbLabel, view.measure ?? '');
      invalidate();
    };
    const resetTool = () => {
      active()?.reset();
      lastInf = null;
      models().setPreview(null);
      useApp.getState().setPreview(EMPTY_PREVIEW);
      publish(last);
    };

    const down = (e: PointerEvent) => {
      const t = active();
      if (e.button !== 0 || !t) return;
      const now = performance.now();
      clicks = now - prevDown.t < 400 && Math.hypot(e.clientX - prevDown.x, e.clientY - prevDown.y) < 5 ? Math.min(clicks + 1, 3) : 1;
      prevDown = { x: e.clientX, y: e.clientY, t: now };
      downAt = { x: e.clientX, y: e.clientY };
      dragged = false;
      lastInf = null;
      t.onPointerDown(ctxFor(e), e);
      publish(e);
    };
    const move = (e: PointerEvent) => {
      const t = active();
      last = e;
      if (!t) return;
      if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) dragged = true;
      lastInf = null;
      t.onPointerMove(ctxFor(e), e);
      publish(e);
    };
    const up = (e: PointerEvent) => {
      if (e.button !== 0 || !downAt) return;
      downAt = null;
      active()?.onPointerUp?.(ctxFor(e), e);
      publish(e);
      dragged = false;
    };

    const deleteSelection = () => {
      const s = useApp.getState().selection;
      if (!s.edges.length && !s.faces.length) return;
      models().commit((m) => { deleteFaces(m, s.faces); deleteEdges(m, s.edges.filter((id) => m.edges[id])); });
      useApp.getState().setSelection(EMPTY_SEL);
    };

    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const app = useApp.getState(), t = active();
      if (t?.onKeyDown && last && t.onKeyDown(ctxFor(last), e)) { publish(last); return e.preventDefault(); }
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase(), m = models();
        if (k === 'z') (e.shiftKey ? m.redo : m.undo)();
        else if (k === 'y') m.redo();
        else if (k === 'a') app.setSelection({ edges: Object.keys(m.model.edges).map(Number), faces: Object.keys(m.model.faces).map(Number) });
        else return;
        resetTool();
        return e.preventDefault();
      }
      if (app.typed || VCB_START.test(e.key)) { // VCB: tastezi direct, fără click în câmp
        if (e.key === 'Enter') {
          app.setTyped('');
          if (t && last) { t.onVcb?.(ctxFor(last), app.typed); publish(last); }
        } else if (e.key === 'Escape') app.setTyped('');
        else if (e.key === 'Backspace') app.setTyped(app.typed.slice(0, -1));
        else if (e.key.length === 1) app.setTyped(app.typed + e.key);
        else return;
        return e.preventDefault();
      }
      if (e.key === 'Escape') { app.setLock(null); resetTool(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') deleteSelection();
      else if (ARROWS[e.key]) app.setLock(app.lock?.equals(ARROWS[e.key]) ? null : ARROWS[e.key]);
      else if (e.key === 'Z' && e.shiftKey) app.view?.zoomExtents();
      else if (!e.shiftKey && !e.altKey && KEYS[e.key.toLowerCase()]) app.setTool(KEYS[e.key.toLowerCase()]);
      else return;
      e.preventDefault();
    };

    const unsub = useApp.subscribe((s, prev) => {
      if (s.tool === prev.tool) return;
      if (!isNav(prev.tool)) TOOL_MODULES[prev.tool].reset();
      lastInf = null;
      models().setPreview(null);
      publish(null);
    });

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    addEventListener('keydown', key);
    publish(null);
    return () => {
      unsub();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      removeEventListener('keydown', key);
    };
  }, [gl, get, invalidate]);

  return null;
}
