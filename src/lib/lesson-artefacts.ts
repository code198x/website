import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

/** Which lesson a URL belongs to: /systems/<system>/<language>/<module>/unit-NN… */
export function lessonContext(pathname: string) {
  const m = pathname.match(/^\/systems\/([^/]+)\/([^/]+)\/([^/]+)\/unit-(\d+)/);
  return m ? { system: m[1], language: m[2], module: m[3], unit: Number(m[4]) } : null;
}

/**
 * Runnable files the lesson build staged for a unit. A source listing or a
 * missing build must never masquerade as a runnable lesson. Cumulative-step
 * lessons publish their completed final step.
 */
export function stagedLessonFiles(directory: string, formats: string[]): string[] {
  if (!existsSync(directory)) return [];
  const runnable = (d: string) => readdirSync(d).filter(f => formats.includes(path.extname(f)) && statSync(path.join(d, f)).isFile());
  const top = runnable(directory).sort();
  if (top.length) return top;
  const steps = path.join(directory, 'steps');
  if (!existsSync(steps)) return [];
  const last = runnable(steps).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1);
  return last ? [`steps/${last}`] : [];
}

/**
 * Whether a C64 program reads the joystick in control port 2. The player
 * starts its joystick switch on for these; for the rest it stays off, because
 * the switch takes the arrow keys and Space away from typing.
 */
export function readsC64Joystick(program: Uint8Array): boolean {
  const bytes = Buffer.from(program);
  return bytes.includes(Buffer.from([0xad, 0x00, 0xdc])) // LDA $DC00
    || bytes.includes(Buffer.from([0xc2, ...Buffer.from('(56320')])); // PEEK(56320
}
