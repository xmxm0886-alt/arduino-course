import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { PartInstance, PinRef, Wire } from '../../circuit/types';
import { disposeOwned } from '../shared/geometry';
import { noOutline } from '../shared/layers';
import { isTestMode } from '../shared/motion';
import { BOARD_REF } from '../../circuit/parts';
import { pinWorld } from './pinPoints';
import { DRAG_SLOP_PX } from './moveDrag';
import { TouchHold } from './touchHold';

const SNAP_PX = 22; // a press or release this close (on screen) to a pin or hole counts as on it
const PART_SNAP_PX = 9; // …but on a part's body only this close: a press on a small part is mostly meant to carry it, not to start a wire
const DRAG_PLANE_Y = 14; // the loose end of a wire being dragged floats at this height (mm)

// Drag a wire in 3D: press near a UNO pin or a free breadboard hole, drag, release near another one. With a finger,
// press and hold the point first (a quick drag orbits the camera, two fingers pinch).
// A press on a part (to turn a knob, press a button, select it) belongs to the part; presses that are not near a
// point are left to the camera controls (orbit).
export function WireDragger({ targets, parts, wires, selected, color, onSelect, onWire, onReconnect }: {
  targets: PinRef[];
  parts: readonly PartInstance[];
  wires: readonly Wire[];
  selected: string | null;
  color: string;
  onSelect(id: string): void;
  onWire(from: PinRef, to: PinRef): void;
  onReconnect(id: string, previous: PinRef, next: PinRef): void;
}) {
  const { camera, gl, scene } = useThree();
  const cameraControls = useThree((s) => s.controls);
  const useThreeControls = useRef(cameraControls);
  useThreeControls.current = cameraControls;
  const points = useMemo(() => targets.map((ref) => ({ ref, world: pinWorld(ref, parts) })), [targets, parts]);
  const ends = useMemo(() => wires.flatMap(wire => [
    { wire, ref: wire.from, world: pinWorld(wire.from, parts), fixed: wire.to },
    { wire, ref: wire.to, world: pinWorld(wire.to, parts), fixed: wire.from },
  ]), [wires, parts]);
  const latest = useRef({ points, ends, selected, onSelect, onWire, onReconnect, parts });
  latest.current = { points, ends, selected, onSelect, onWire, onReconnect, parts };

  const fx = useMemo(() => {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = noOutline(new THREE.Line(geo, new THREE.LineBasicMaterial({ color, linewidth: 2, depthTest: false })));
    line.renderOrder = 20;
    line.visible = false;
    const ring = noOutline(new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.35, 8, 24), new THREE.MeshBasicMaterial({ color, depthTest: false })));
    ring.rotation.x = Math.PI / 2;
    ring.renderOrder = 21;
    ring.visible = false;
    return { line, ring, geo };
  }, [color]);
  useEffect(() => () => { disposeOwned(fx.line); disposeOwned(fx.ring); }, [fx]);

  useEffect(() => {
    const el = gl.domElement;
    const screen = (v: THREE.Vector3) => {
      const p = v.clone().project(camera), r = el.getBoundingClientRect();
      return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height };
    };
    const nearest = (x: number, y: number, radius = SNAP_PX, holes = true) => {
      let best: { ref: PinRef; world: THREE.Vector3 } | null = null, bestD = radius * radius;
      for (const p of latest.current.points) {
        if (!holes && BOARD_REF.test(p.ref)) continue;
        const s = screen(p.world), d = (s.x - x) ** 2 + (s.y - y) ** 2;
        if (d <= bestD) { bestD = d; best = p; }
      }
      return best;
    };
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DRAG_PLANE_Y), hit = new THREE.Vector3();
    const looseEnd = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      return ray.ray.intersectPlane(plane, hit) ?? hit;
    };
    const setLine = (a: THREE.Vector3, b: THREE.Vector3) => {
      const pos = fx.geo.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(0, a.x, a.y, a.z); pos.setXYZ(1, b.x, b.y, b.z); pos.needsUpdate = true;
      fx.geo.computeBoundingSphere();
    };

    const onPart = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      const tagOf = (o: THREE.Object3D | null) => { for (; o; o = o.parent) { if (o.userData?.buildBoard) return 'board'; if (o.userData?.buildPart) return 'part'; if (o.userData?.buildWire) return 'wire'; } return null; };
      const hits = ray.intersectObjects(scene.children, true).filter(h => h.object.visible && h.object.type !== 'Line');
      const first = hits[0];
      // The selected handles are drawn above the circuit, so they take priority over obscuring geometry.
      const handle = hits.find(hit => hit.object.userData.wireHandle);
      let end: typeof ends[number] | undefined;
      if (handle || first) {
        let side: 'from' | 'to' | undefined;
        for (let object: THREE.Object3D | null = (handle ?? first).object; object; object = object.parent) {
          side ??= object.userData.wireEnd;
          const id = object.userData.buildWire;
          if (id && side) {
            end = latest.current.ends.find(item => item.wire.id === id && item.ref === item.wire[side!]);
            break;
          }
        }
      }
      const body = hits.find(h => tagOf(h.object) !== 'wire');
      if (body?.object.userData.buttonHousing) {
        for (let object: THREE.Object3D | null = body.object; object; object = object.parent) {
          if (object.userData.looseButton) return { kind: 'button-handle', end };
        }
      }
      return { kind: tagOf(body?.object ?? null), end };
    };
    // The wire follows one pointer only (its pointerId); another finger landing ends it, so pinch still works.
    let cancelGesture: (() => void) | undefined;
    const drag = (start: { ref: PinRef; world: THREE.Vector3 }, press: PointerEvent, afterwards: () => void, end?: typeof ends[number]) => {
      const pointerId = press.pointerId;
      let moved = !end;
      fx.line.material.color.set(end?.wire.color ?? color);
      fx.ring.material.color.set(end?.wire.color ?? color);
      fx.line.visible = true;
      setLine(start.world, start.world);
      let over: typeof start | null = null;
      const move = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        if (!moved) moved = Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) >= DRAG_SLOP_PX;
        if (!moved) return;
        over = nearest(e.clientX, e.clientY);
        if (over?.ref === start.ref) over = null;
        fx.ring.visible = !!over;
        if (over) fx.ring.position.copy(over.world).setY(over.world.y + 0.3);
        setLine(start.world, over ? over.world : looseEnd(e.clientX, e.clientY));
      };
      const cleanup = () => {
        cancelGesture = undefined;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        window.removeEventListener('pointerdown', finish);
        fx.line.visible = fx.ring.visible = false;
        afterwards();
      };
      const finish = (e: PointerEvent) => {
        if (e.type === 'pointerdown' ? e.pointerId === pointerId : e.pointerId !== pointerId) return;
        const rect = el.getBoundingClientRect();
        const droppedInside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
        cleanup();
        if (e.type !== 'pointerup' || !droppedInside || !over) return;
        if (end) latest.current.onReconnect(end.wire.id, end.ref, over.ref);
        else latest.current.onWire(start.ref, over.ref);
      };
      cancelGesture = cleanup;
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      window.addEventListener('pointerdown', finish);
    };
    const controls = () => (useThreeControls.current as { enabled: boolean } | null);

    const down = (ev: PointerEvent) => {
      if (ev.button !== 0 || cancelGesture) return;
      // A hole or pin of anything wins over carrying it: pressing a breadboard hole (or a module's pin) pulls a wire. On a part's
      // body only a press right on a pin does; elsewhere the part is carried.
      const { kind: hitPart, end: visibleEnd } = onPart(ev.clientX, ev.clientY);
      if (hitPart === 'button-handle' && !visibleEnd) return; // loose button housing is a drag handle; its metal legs still start wires
      const onBody = hitPart === 'part';
      const point = nearest(ev.clientX, ev.clientY, onBody ? PART_SNAP_PX : SNAP_PX, !onBody);
      const distance = (world: THREE.Vector3) => {
        const p = screen(world);
        return Math.hypot(ev.clientX - p.x, ev.clientY - p.y);
      };
      const { ends, selected } = latest.current;
      const end = ends.filter(item => distance(item.world) <= PART_SNAP_PX)
        .sort((a, b) => distance(a.world) - distance(b.world) || Number(b.wire.id === selected) - Number(a.wire.id === selected))[0];
      const reconnect = visibleEnd ?? (end && (!point || distance(end.world) <= distance(point.world)) ? end : undefined);
      const start = reconnect ? { ref: reconnect.fixed, world: pinWorld(reconnect.fixed, latest.current.parts) } : point;
      if (!start) return; // not near a point: let the camera orbit
      if (ev.pointerType !== 'touch' || visibleEnd) { // mouse and pen: a press on a point starts the wire at once
        ev.stopImmediatePropagation();
        ev.preventDefault();
        if (reconnect) latest.current.onSelect(reconnect.wire.id);
        const c = controls();
        const enabled = c?.enabled;
        if (c) c.enabled = false;
        drag(start, ev, () => { if (c && enabled !== undefined) c.enabled = enabled; }, reconnect);
        return;
      }
      // touch: the camera keeps the finger (orbit / pinch) unless it is held still on the point
      const hold = new TouchHold(() => {
        cleanup();
        const c = controls();
        const enabled = c?.enabled;
        if (c) c.enabled = false;
        if (reconnect) latest.current.onSelect(reconnect.wire.id);
        drag(start, ev, () => { if (c && enabled !== undefined) c.enabled = enabled; }, reconnect);
      });
      const track = (e: PointerEvent) => {
        if (e.pointerId !== ev.pointerId) { if (e.type === 'pointerdown') { hold.second(); cleanup(); } return; }
        if (e.type === 'pointerdown') return; // the press that started the hold, reaching the window
        if (e.type === 'pointermove') hold.move(e.clientX, e.clientY); else { hold.up(); cleanup(); }
      };
      const cleanup = () => {
        cancelGesture = undefined;
        for (const t of ['pointermove', 'pointerup', 'pointercancel', 'pointerdown'] as const) window.removeEventListener(t, track);
      };
      cancelGesture = () => { hold.up(); cleanup(); };
      for (const t of ['pointermove', 'pointerup', 'pointercancel', 'pointerdown'] as const) window.addEventListener(t, track);
      hold.down(ev.clientX, ev.clientY);
    };
    el.addEventListener('pointerdown', down, { capture: true }); // before the camera controls see the press
    if (isTestMode()) (window.__rq ??= { debug: {} }).debug.buildPinScreen = (ref: string) => screen(pinWorld(ref, latest.current.parts));
    return () => { cancelGesture?.(); el.removeEventListener('pointerdown', down, { capture: true }); };
  }, [camera, gl, scene, fx, color]);

  return <><primitive object={fx.line} /><primitive object={fx.ring} /></>;
}
