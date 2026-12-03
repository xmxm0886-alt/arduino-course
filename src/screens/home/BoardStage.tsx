import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Group } from 'three';
import { componentThumb } from '../../content/projects/thumbs';
import { buildUnoBoard } from '../../three/boards/uno/UnoBoard';
import { disposeOwned } from '../../three/shared/geometry';
import { LAYER_NO_OUTLINE } from '../../three/shared/layers';
import { MATERIALS } from '../../three/shared/materials';
import { useReducedMotion } from '../../three/shared/motion';
import { ROOM_ENV } from '../../three/workbench/roomEnvironment';
import { GlErrorBoundary } from '../../three/workbench/GlErrorBoundary';
import { GlGuardCard, useContextGuard } from '../../three/workbench/ContextGuard';

const SHARED_MATERIALS = new Set<object>(Object.values(MATERIALS));

function Sculpture({ moving }: { moving: boolean }) {
  const float = useRef<Group>(null);
  const elapsed = useRef(0);
  const anisotropy = useThree(state => state.gl.capabilities.getMaxAnisotropy());
  const { group, leds } = useMemo(() => buildUnoBoard(14, anisotropy), [anisotropy]);
  useEffect(() => {
    leds.ON.set(1);
    return () => disposeOwned(group, SHARED_MATERIALS);
  }, [group, leds]);

  useFrame((_, delta) => {
    if (!moving || !float.current) return;
    elapsed.current += Math.min(delta, .06);
    float.current.position.y = 7 + 2.2 * Math.sin(elapsed.current * 1.1);
    float.current.rotation.z = .045 * Math.sin(elapsed.current * .75);
  });

  return (
    <>
      <group ref={float} position={[0, 7, 0]}>
        <primitive object={group} />
      </group>
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -11, 0]}>
        <mesh>
          <ringGeometry args={[43, 43.3, 96]} />
          <meshBasicMaterial color="#70ebca" transparent opacity={.48} />
        </mesh>
        <mesh>
          <ringGeometry args={[48, 48.18, 96]} />
          <meshBasicMaterial color="#88eac9" transparent opacity={.24} />
        </mesh>
        <mesh>
          <ringGeometry args={[39, 39.25, 96, 1, -.25, 1.35]} />
          <meshBasicMaterial color="#c9ffeb" transparent opacity={.8} />
        </mesh>
      </group>
    </>
  );
}

export function BoardStage() {
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const guard = useContextGuard(true);
  const moving = !paused && !reducedMotion && guard.state === 'ok';

  return (
    <section className="board-stage" aria-label="UNO R3 开发板三维展示">
      <img className="board-stage__fallback" src={componentThumb('uno')} alt="" width={480} height={336} />
      <div className="board-stage__render">
        <GlErrorBoundary onReload={guard.reload}>
          <Canvas
            key={guard.canvasKey}
            camera={{ position: [72, 70, 103], fov: 34, near: 1, far: 450 }}
            gl={{ antialias: true, alpha: true }}
            scene={{ environment: ROOM_ENV, environmentIntensity: .52 }}
            dpr={[1, 1.5]}
            frameloop={moving ? 'always' : 'demand'}
            onCreated={({ camera, gl }) => {
              camera.layers.enable(LAYER_NO_OUTLINE);
              guard.onCanvas(gl.domElement);
            }}
          >
            <hemisphereLight args={['#eafff9', '#49675d', 1.55]} />
            <directionalLight color="#ffffff" position={[-45, 85, 65]} intensity={2.35} />
            <directionalLight color="#60f6d4" position={[45, 20, -45]} intensity={1.55} />
            <Sculpture moving={moving} />
            <OrbitControls target={[0, 3, 0]} autoRotate={moving} autoRotateSpeed={.78} enableZoom={false} enablePan={false}
              minPolarAngle={.42} maxPolarAngle={Math.PI / 2.15} />
          </Canvas>
        </GlErrorBoundary>
        <GlGuardCard state={guard.state} onReload={guard.reload} />
      </div>
      <div className="board-stage__caption">
        <span>UNO R3 开发板</span>
        {!reducedMotion && <button type="button" onClick={() => setPaused(value => !value)}>{paused ? '继续旋转' : '暂停旋转'}</button>}
      </div>
    </section>
  );
}
