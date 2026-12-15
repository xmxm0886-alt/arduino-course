import { COMPONENTS } from './components';
import type { Icon, ProjectInfo, Rich } from './en/projects';
import type { Project } from './projects';
import { GND_SOCKETS } from '../circuit/board';
import { pinLabel } from '../circuit/pointLabel';
import type { PinRef } from '../circuit/types';

const PWM = new Set([3, 5, 6, 9, 10, 11]);

// What a wire is for, from the points it joins.
export function wireMeaning(from: PinRef, to: PinRef): string {
  const pins = [from, to].filter((r) => r.startsWith('uno.')).map((r) => r.slice(4));
  const bus = [from, to].find((r) => /\.(SDA|SCL)$/.test(r));
  if (bus) return bus.endsWith('SDA') ? 'I²C 数据线：在显示屏与开发板之间传输数据。' : 'I²C 时钟线：协调通信时序。';
  if (pins.some((pin) => pin === 'GND' || GND_SOCKETS.includes(pin))) return '接地线：为电流提供返回路径。';
  if (pins.includes('5V')) return '电源线：由开发板提供 5 V。';
  if (pins.includes('3V3')) return '电源线：由开发板提供 3.3 V。';
  const analog = pins.find((p) => /^A[0-5]$/.test(p));
  if (analog) return '模拟输入：默认参考电压下将 0–5 V 转换为 0–1023。';
  const digital = pins.find((p) => /^D\d+$/.test(p));
  if (digital) return PWM.has(Number(digital.slice(1))) ? '支持 PWM 的数字引脚：可输出高低电平，也可用 analogWrite() 调节。' : '数字引脚：可读取或输出高低电平。';
  return '连接两个接线点。';
}

const ICONS: Icon[] = ['chip', 'bolt', 'output', 'resistor', 'serial', 'community'];
const side = (r: PinRef) => (r.startsWith('uno.') ? 0 : 1); // the UNO's end first

// The four tabs of Home's info card for a project, from the project's own data (its text, its wires, its parts).
export function buildProjectInfo(project: Project): ProjectInfo {
  const types = [...new Set(project.build.parts.map((p) => p.type))];
  const specs = types.flatMap((ty) => COMPONENTS[ty].specs.slice(0, 2).map((s) => ({ label: `${COMPONENTS[ty].name} · ${s.label}`, value: s.value })));
  return {
    title: project.title,
    overview: { text: project.about, points: project.learn.map((text, i): { icon: Icon; text: Rich } => ({ icon: ICONS[i % ICONS.length], text: [text] })) },
    pinout: {
      subtitle: '电路中各条导线的连接方式。',
      rows: project.build.wires.map((w) => {
        const [a, b] = side(w.from) <= side(w.to) ? [w.from, w.to] : [w.to, w.from];
        return { pin: pinLabel(a), color: w.color, to: pinLabel(b), does: wireMeaning(w.from, w.to) };
      }),
    },
    example: project.tryIt.map((s): Rich => [s]),
    specs: specs.length ? specs : [{ label: '开发板', value: 'UNO R3, ATmega328P' }],
  };
}
