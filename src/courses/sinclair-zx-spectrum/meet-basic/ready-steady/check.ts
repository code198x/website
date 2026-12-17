/**
 * Meet BASIC, Keep Moving, stage 22: waiting for a key properly.
 * The walker crosses with P held. The words come back and wait, even though P
 * is still down, until it is let go and a key is pressed again.
 */
import { check, fail, pass, type Look } from '../../../../lib/course-check';
import { stopped } from '../walking';

const text = (look: Look) => look.screenText().slice(0, 22).join('\n');
/** With P still held after the walk, looks taken often enough to catch the walker setting off again. */
const STILL_HELD = Array.from({ length: 14 }, (_, at) => 450 + at * 7);

export default check({
  language: 'basic',
  run: {
    frames: 710,
    keys: [{ key: 'p', at: 100, frames: 10 }, { key: 'p', at: 130, frames: 430 }, { key: 'p', at: 640, frames: 20 }],
    looks: [90, ...STILL_HELD, 630, 700],
  },
  test(machine) {
    const ended = stopped(machine, 'the walker stands still');
    if (ended) return ended;
    const [first, ...rest] = machine.looks();
    const waiting = text(first);
    const again = rest.pop()!;
    const letGo = rest.pop()!;
    if (!/key|press/i.test(waiting)) return fail('The walk had already begun, and nobody had pressed a key. The words should stay until someone does.');
    if (rest.some((look) => text(look) !== waiting)) {
      return new Set([...rest, letGo].map(text)).size === 1
        ? fail('The walker crossed with P held, and the words that ask for a key never came back.')
        : fail('The walker crossed with P held, and set straight off again. P was still down, so the program took it for a press and the words were gone before anyone could read them.');
    }
    if (text(letGo) !== waiting) return fail('The words waited, but the walk began as soon as P was let go. It should wait for another press.');
    if (text(again) === waiting) return fail('The words waited, but pressing a key no longer starts the walk.');
    return pass('The words waited while P was still held and after it was let go. The next press started the walk.');
  },
});
