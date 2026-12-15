import type { PartType } from '../circuit/types';

// 自由搭建和元件介绍使用同一份清单，新增元件时两处同步。
export const PART_CATEGORIES: { key: 'basic' | 'output' | 'sensor'; types: PartType[] }[] = [
  { key: 'basic', types: ['breadboard', 'led', 'resistor', 'button', 'pot', 'diode', 'npn'] },
  { key: 'output', types: ['rgb', 'buzzer', 'traffic', 'motor', 'servo', 'stepper', 'oled'] },
  { key: 'sensor', types: ['ldr', 'tmp36', 'fsr', 'hcsr04', 'sound', 'soil'] },
];
