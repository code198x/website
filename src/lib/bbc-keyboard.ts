/**
 * A visitor's keyboard as a BBC Micro's.
 *
 * The two have their symbols in different places, so a symbol goes by the
 * character typed, not by where its key is: whatever types `"` on the
 * visitor's keyboard presses SHIFT and 2 on the BBC's. SHIFT therefore follows
 * the character while a symbol is held, and the visitor's own Shift otherwise.
 *
 * Caps Lock is the BBC's own, which starts on: each press of the visitor's
 * presses it, and the visitor's light says nothing about it. A Mac reports
 * that key going down when its light comes on and up when it goes off, where
 * others report both each time. So going down is a press, and going up is one
 * only if the light has changed since.
 */
import { bbcKeyFor } from './bbc-typing';

const NAMED: Record<string, string> = {
  Enter: 'enter', NumpadEnter: 'enter', Space: 'space', Backspace: 'delete', Delete: 'delete', Escape: 'escape',
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ControlLeft: 'ctrl', ControlRight: 'ctrl',
  F1: 'f1', F2: 'f2', F3: 'f3', F4: 'f4', F5: 'f5', F6: 'f6', F7: 'f7', F8: 'f8', F9: 'f9',
};

/** Frames a key stays down for the BBC Micro to notice it, and up before it can notice it again. */
const DOWN = 3;
const UP = 2;

/**
 * Key presses on their way to the machine, kept in order.
 *
 * On a busy computer a press and its release can both arrive between two
 * frames, and a machine given both at once never sees the key. So a release
 * waits until the key has been down for long enough, and what follows waits with it.
 */
export class KeyQueue {
  #events: { key: string; down: boolean }[] = [];
  #changed = new Map<string, number>();
  #frame = 0;
  constructor(private press: (key: string, down: boolean) => void) {}

  add(key: string, down: boolean): void {
    this.#events.push({ key, down });
  }

  /** Nothing is on its way, and nothing is waiting to be let go. */
  get idle(): boolean { return !this.#events.length; }

  /** Call before each frame. */
  next(): void {
    this.#frame++;
    while (this.#events.length) {
      const { key, down } = this.#events[0];
      if (this.#frame - (this.#changed.get(key) ?? -DOWN) < (down ? UP : DOWN)) return;
      this.press(key, down);
      this.#changed.set(key, this.#frame);
      this.#events.shift();
    }
  }
}

export interface KeyPress { code: string; key: string; metaKey?: boolean; repeat?: boolean; getModifierState?(key: string): boolean }

export class BbcKeyboard {
  #held = new Map<string, { key: string; shift?: boolean }>();
  #hostShift = new Set<string>();
  #shift = false;
  #light: boolean | undefined;
  constructor(private send: (key: string, down: boolean) => void) {}

  /** Presses a key; false if the BBC Micro has nothing for it, so the page can have it. */
  press(event: KeyPress): boolean {
    const { code, key, metaKey } = event;
    if (metaKey) return false;
    if (this.#capsLock(event, true)) return true;
    if (code.startsWith('Shift')) {
      this.#hostShift.add(code);
      this.#settleShift();
      return true;
    }
    if (this.#held.has(code)) return true;
    const letter = /^Key[A-Z]$/.test(code) && /^[A-Za-z]$/.test(key);
    const chord = NAMED[code] ? { key: NAMED[code] } : letter ? { key: key.toLowerCase() } : key.length === 1 ? bbcKeyFor(key) : null;
    if (!chord) return false;
    this.#held.set(code, chord);
    this.#settleShift();
    this.send(chord.key, true);
    return true;
  }

  release(event: KeyPress | string): boolean {
    if (typeof event !== 'string' && this.#capsLock(event, false)) return true;
    const code = typeof event === 'string' ? event : event.code;
    if (this.#hostShift.delete(code)) {
      this.#settleShift();
      return true;
    }
    const chord = this.#held.get(code);
    if (!chord) return false;
    this.#held.delete(code);
    if (![...this.#held.values()].some(({ key }) => key === chord.key)) this.send(chord.key, false);
    this.#settleShift();
    return true;
  }

  releaseAll(): void {
    this.#hostShift.clear();
    for (const code of [...this.#held.keys()]) this.release(code);
    this.#settleShift();
  }

  /** Whether the event is Caps Lock's. Presses the BBC's if it stands for a press. */
  #capsLock(event: KeyPress, down: boolean): boolean {
    const light = event.getModifierState?.('CapsLock') ?? false;
    const changed = light !== this.#light;
    this.#light = light;
    if (event.code !== 'CapsLock') return false;
    if (down ? !event.repeat : changed) {
      this.send('caps', true);
      this.send('caps', false);
    }
    return true;
  }

  #settleShift() {
    const symbol = [...this.#held.values()].findLast(({ shift }) => shift !== undefined);
    const wanted = symbol?.shift ?? this.#hostShift.size > 0;
    if (wanted === this.#shift) return;
    this.#shift = wanted;
    this.send('shift', wanted);
  }
}
