import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Raycaster, Vector2, Vector3 } from 'three';
import { infer, type Inference } from '../inference/infer';
import type { Id } from '../model/types';
import { EMPTY_PREVIEW, isNav, useApp } from '../store/app';
import { useModel } from '../store/model';
import { TOOL_MODULES } from '../tools';
import type { ToolCtx } from '../tools/types';
import { KEYS } from '../ui/tools';
import { pickFace } from './registry';

const ARROWS: Record<string, Vector3> = { ArrowRight: new Vector3(1, 0, 0), ArrowLeft: new Vector3(0, 1, 0), ArrowUp: new Vector3(0, 0, 1) };

// Leagă mouse-ul și tastatura de unealta activă; publică preview-ul și VCB-ul în store.
export function ToolController() {
  const { gl, get, invalidate } = useThree();

  useEffect(() => {
    const el = gl.domElement, raycaster = new Raycaster();
    let last: PointerEvent | null = null, downAt: { x: number; y: number } | null = null, dragged = false;
    let lastInf: Inference | null = null, hoverEdge: Id | undefined;
    const active = () => { const t = useApp.getState().tool; return isNav(t) ? null : TOOL_MODULES[t]; };

    const ctxFor = (e: PointerEvent): ToolCtx => ({
      dragged,
      commit: (fn) => useModel.getState().commit(fn),
      model: () => useModel.getState().model,
      infer(opts = {}) {
        const { camera } = get(), r = el.getBoundingClientRect();
        const mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
        camera.updateMatrixWorld();
        raycaster.setFromCamera(new Vector2((mouse.x / r.width) * 2 - 1, -(mouse.y / r.height) * 2 + 1), camera);
        const model = useModel.getState().model;
        const toScreen = (p: Vector3) => {
          const q = p.clone().project(camera);
          return Math.abs(q.z) > 1 ? { x: 1e9, y: 1e9 } : { x: ((q.x + 1) / 2) * r.width, y: ((1 - q.y) / 2) * r.height };
        };
        const res = infer({
          model, ray: raycaster.ray, mouse, toScreen, hitFace: () => pickFace(raycaster, model), ...opts,
          refEdges: [...(opts.refEdges ?? []), ...(hoverEdge !== undefined ? [hoverEdge] : [])],
          lock: opts.from ? useApp.getState().lock : null,
        });
        if (res?.edgeId !== undefined && (res.kind === 'onEdge' || res.kind === 'midpoint')) hoverEdge = res.edgeId;
        lastInf = res;
        return res;
      },
    });

    const publish = (e: PointerEvent | null) => {
      const t = active(), app = useApp.getState();
      if (!t) return;
      const view = t.preview(), r = el.getBoundingClientRect();
      const show = lastInf && lastInf.kind !== 'free';
      app.setPreview({
        lines: view.lines,
        marker: show ? { p: lastInf!.p, color: lastInf!.color } : undefined,
        label: show && e && lastInf!.label ? { text: lastInf!.label, x: e.clientX - r.left + 16, y: e.clientY - r.top + 16 } : undefined,
      });
      app.setVcb(view.label ?? t.vcbLabel, view.measure ?? '');
      invalidate();
    };
    const resetTool = () => { active()?.reset(); lastInf = null; useApp.getState().setPreview(EMPTY_PREVIEW); publish(null); };

    const down = (e: PointerEvent) => {
      const t = active();
      if (e.button !== 0 || !t) return;
      downAt = { x: e.clientX, y: e.clientY };
      dragged = false;
      t.onPointerDown(ctxFor(e), e);
      publish(e);
    };
    const move = (e: PointerEvent) => {
      const t = active();
      last = e;
      if (!t) return;
      if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) dragged = true;
      t.onPointerMove(ctxFor(e), e);
      publish(e);
    };
    const up = (e: PointerEvent) => {
      if (e.button !== 0 || !downAt) return;
      downAt = null;
      const t = active();
      if (t && dragged) { t.onPointerUp?.(ctxFor(e), e); publish(e); }
      dragged = false;
    };

    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const app = useApp.getState(), t = active();
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase(), m = useModel.getState();
        if (k === 'z') (e.shiftKey ? m.redo : m.undo)();
        else if (k === 'y') m.redo();
        else return;
        resetTool();
        return e.preventDefault();
      }
      if (t?.onKeyDown && last && t.onKeyDown(ctxFor(last), e)) return e.preventDefault();
      if (app.typed || /^[0-9.,-]$/.test(e.key)) { // VCB: tastezi direct, fără click în câmp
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
