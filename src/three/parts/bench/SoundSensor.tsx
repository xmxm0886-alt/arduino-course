import { useMemo } from 'react';
import * as THREE from 'three';
import { PART_DEFS, SOUND_THRESHOLD, soundDetected } from '../../../circuit/parts';
import { rbox } from '../../shared/geometry';
import { std } from '../../shared/materials';
import type { PartView } from '../partView';
import { castSolid, decal, headerPlastic, pinMesh, silkText, smd, soic, SMD_CAP, SMD_RES, useDisposeOwned } from './sensing/common';

const PCB_WIDTH = 16;
const PCB_DEPTH = 32;
const PCB_TOP = 3;
const HEADER = PART_DEFS.sound.bench!.pins;

function buildSensor() {
  const model = new THREE.Group();
  const board = rbox(PCB_WIDTH, 1.6, PCB_DEPTH, 0.35, std('#123B65', 0.65));
  board.position.y = PCB_TOP - 0.8;
  model.add(board);

  const microphone = new THREE.Group();
  const metal = std('#C8CBD0', 0.35, 0.7);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 5.3, 40).rotateX(Math.PI / 2), metal);
  shell.position.z = 2.2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(4.1, 32), std('#2A2C33', 0.85));
  face.position.z = 4.87;
  const aperture = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), std('#0D1014', 0.9));
  aperture.position.z = 4.89;
  microphone.position.set(0, 5.25, 15.5);
  microphone.add(shell, face, aperture);
  model.add(microphone);

  const trim = rbox(7.4, 5.1, 7.4, 0.4, std('#1756BC', 0.56));
  trim.position.set(-1.7, PCB_TOP + 2.55, -4.8);
  model.add(trim);
  const screw = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.45, 24), metal);
  screw.add(cap);
  const slot = std('#4C5058', 0.75);
  for (const angle of [0, Math.PI / 2]) {
    const groove = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.02, 0.32), slot);
    groove.position.y = 0.23;
    groove.rotation.y = angle;
    screw.add(groove);
  }
  screw.position.set(-1.7, PCB_TOP + 5.2, -4.8);
  model.add(screw);

  const chip = soic(4, 4.8, 3.7);
  chip.position.set(1.45, PCB_TOP, 4);
  model.add(chip);
  for (const [x, z, material] of [[-4.6, 1.6, SMD_CAP], [-4.7, 5.2, SMD_RES], [-3.7, 9, SMD_CAP], [3.2, 10, SMD_RES], [5.7, 0.5, SMD_RES]] as const) {
    const part = smd(2.9, 1.45, 0.8, material);
    part.position.set(x, PCB_TOP, z);
    model.add(part);
  }

  model.add(headerPlastic(3, 0, PCB_TOP, HEADER.GND[2]));
  for (const [x, y, z] of Object.values(HEADER)) model.add(pinMesh(x, z, PCB_TOP, y));
  const silk = decal(PCB_WIDTH, PCB_DEPTH, 24, (c, w, h) => {
    for (const [name, [x]] of Object.entries(HEADER)) silkText(c, name, w / 2 + x * 24, 138, 18, 700);
    silkText(c, 'SOUND', w / 2 + 4.2 * 24, h / 2 - 30, 27, 700);
    silkText(c, 'PWR', 54, 222, 16, 700);
    silkText(c, 'OUT', w - 48, 222, 16, 700);
  });
  silk.rotation.x = -Math.PI / 2;
  silk.position.y = PCB_TOP + 0.025;
  model.add(silk);
  return { model: castSolid(model), screw };
}

export function SoundSensor({ inputs, state }: PartView) {
  const { model, screw } = useMemo(buildSensor, []);
  useDisposeOwned(model);
  const threshold = inputs.soundThreshold ?? SOUND_THRESHOLD;
  const powerOn = !!state?.powered;
  const outputOn = powerOn && soundDetected(inputs);
  screw.rotation.y = ((threshold - SOUND_THRESHOLD) / 100) * Math.PI * 1.5;

  return (
    <>
      <primitive object={model} />
      <mesh position={[-5.8, PCB_TOP + 0.45, -8.4]}>
        <boxGeometry args={[1.7, 0.9, 1.45]} />
        <meshStandardMaterial color="#F07C60" emissive="#FA2C18" emissiveIntensity={powerOn ? 1.6 : 0} />
      </mesh>
      <mesh position={[5.8, PCB_TOP + 0.45, -8.4]}>
        <boxGeometry args={[1.7, 0.9, 1.45]} />
        <meshStandardMaterial color="#80D29C" emissive="#31EC5A" emissiveIntensity={outputOn ? 2 : 0} />
      </mesh>
    </>
  );
}
