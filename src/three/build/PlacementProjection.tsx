import { useLayoutEffect, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { holeUnder } from '../../circuit/parts';
import type { PartInstance } from '../../circuit/types';
import { BB } from '../breadboard/breadboardGeometry';
import { BENCH } from './pinPoints';

export type PlacementProjectionFn = (clientX: number, clientY: number) => { x: number; z: number } | null;

// Use the visible top of the breadboard for hole placement and the workbench surface for loose parts.
export function PlacementProjection({ projection, boards }: {
  projection: RefObject<PlacementProjectionFn | null>;
  boards?: readonly PartInstance[];
}) {
  const { camera, gl } = useThree();
  useLayoutEffect(() => {
    const ray = new Raycaster();
    const normal = new Vector3(0, 1, 0);
    const table = new Plane(normal, 0);
    const breadboard = new Plane(normal, -(BB.H + BENCH.breadboard[1]));
    const point = new Vector3();
    projection.current = (clientX, clientY) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ray.setFromCamera(new Vector2(
        (clientX - rect.left) * 2 / rect.width - 1,
        1 - (clientY - rect.top) * 2 / rect.height,
      ), camera);
      if (boards && ray.ray.intersectPlane(breadboard, point) && holeUnder(boards, point.x, point.z)) {
        return { x: point.x, z: point.z };
      }
      if (!ray.ray.intersectPlane(table, point)) return null;
      return { x: Math.round(point.x), z: Math.round(point.z) };
    };
    return () => { projection.current = null; };
  }, [boards, camera, gl, projection]);
  return null;
}
