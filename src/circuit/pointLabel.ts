import { t, type StringKey } from '../i18n/en';
import type { PinRef } from './types';

// Keep the printed pin names and hole coordinates in each localized label.
export function pinLabel(ref: PinRef): string {
  const [part, pin] = [ref.slice(0, ref.indexOf('.')), ref.slice(ref.indexOf('.') + 1)];
  if (part === 'uno') return `UNO ${pin.startsWith('GND_P') ? `GND（电源 ${pin.slice(5)}）` : pin}`;
  const board = part === 'bb' ? '' : /^breadboard\d+$/.test(part) ? `面包板 ${part.slice(10)} · ` : null; // a hole of a breadboard (the first has no number)
  if (board === null) { const type = part.replace(/\d+$/, ''); return `${t(`build.part.${type}` as StringKey)} ${part.slice(type.length)} › ${pin}`; } // a module's pin
  const rail = pin.match(/^([TB][+-])(\d+)$/);
  if (rail) return `${board}${t(`build.wiring.rail.${rail[1]}` as StringKey)} ${rail[2]}`;
  return `${board}插孔 ${pin}`;
}
