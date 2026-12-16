/** The parts of a BBC stage that need no ROMs, so CI runs them: typing, the keyboard, refusals, and the ROM files themselves. */
import { beforeAll, describe, expect, it } from 'vitest';
import { buildBasic, default as initBuild198x } from '@build198x/web';
import { describeUnknown, identifyBbcRom } from './bbc-firmware';
import { BbcKeyboard, KeyQueue } from './bbc-keyboard';
import { packageFile } from './bbc-roms.node';
import { bbcStrokes, buildBbcBasic, promptLines } from './bbc-run';
import { bbcScreen, bbcText, type Memory } from './bbc-memory';

beforeAll(() => initBuild198x({ module_or_path: packageFile('@build198x/web/build198x_web_bg.wasm') }));

describe('typing a line', () => {
  const pressed = (line: string, locked: boolean) => (bbcStrokes(line, locked) as { down: string[] }[]).filter(({ down }) => down.length).map(({ down }) => down.join('+'));
  it('presses Caps Lock only where the case changes, and leaves it as it was', () => {
    expect(pressed('RUN', true)).toEqual(['r', 'u', 'n', 'enter']);
    expect(pressed('Jo 2', true)).toEqual(['j', 'caps', 'o', 'space', '2', 'caps', 'enter']);
    expect(pressed('ab', false)).toEqual(['a', 'b', 'enter']);
  });
  it('holds SHIFT for the symbols that need it', () => {
    expect(pressed('"=+-', true)).toEqual(['shift+2', 'shift+minus', 'shift+semicolon', 'minus', 'enter']);
  });
  it('names a character the machine has no key for', () => {
    expect(bbcStrokes('5 €', true)).toEqual({ untypable: '€' });
  });
  it('takes a prompt stage’s lines one by one, and says which of them can’t be typed', () => {
    expect(promptLines('MODE 1\r\n\n  CLS \n')).toEqual(['MODE 1', 'CLS']);
    expect(promptLines('CLS\nPRINT “ADA”')).toEqual({ problem: "This line has a character that isn't on a BBC Micro's keys, “: PRINT “ADA”" });
  });
});

describe("a visitor's keyboard", () => {
  const typing = () => {
    const sent: string[] = [];
    return { sent, keyboard: new BbcKeyboard((key, down) => sent.push(`${down ? '+' : '-'}${key}`)) };
  };
  it('presses SHIFT for a symbol the visitor has unshifted, and lets it go afterwards', () => {
    const { sent, keyboard } = typing();
    keyboard.press({ code: 'Equal', key: '=' });
    keyboard.release('Equal');
    expect(sent).toEqual(['+shift', '+minus', '-minus', '-shift']);
  });
  it('lets SHIFT go for a symbol the visitor has shifted, then gives it back', () => {
    const { sent, keyboard } = typing();
    keyboard.press({ code: 'ShiftLeft', key: 'Shift' });
    keyboard.press({ code: 'Semicolon', key: ':' });
    keyboard.release('Semicolon');
    keyboard.release('ShiftLeft');
    expect(sent).toEqual(['+shift', '-shift', '+colon', '-colon', '+shift', '-shift']);
  });
  it('keeps the visitor’s own Shift for letters, and repeats nothing', () => {
    const { sent, keyboard } = typing();
    keyboard.press({ code: 'ShiftLeft', key: 'Shift' });
    keyboard.press({ code: 'KeyA', key: 'A' });
    keyboard.press({ code: 'KeyA', key: 'A' });
    keyboard.releaseAll();
    expect(sent).toEqual(['+shift', '+a', '-a', '-shift']);
  });
  it('presses the BBC Micro’s Caps Lock once for each press, on a Mac and elsewhere', () => {
    const caps = (light: boolean) => ({ code: 'CapsLock', key: 'CapsLock', getModifierState: () => light });
    const plain = (light: boolean) => ({ code: 'KeyA', key: 'a', getModifierState: () => light });
    const press = ['+caps', '-caps'];
    const mac = typing();
    mac.keyboard.press(plain(false));
    mac.keyboard.release(plain(false));
    mac.keyboard.press(caps(true));
    mac.keyboard.release(caps(false));
    expect(mac.sent).toEqual(['+a', '-a', ...press, ...press]);
    const other = typing();
    other.keyboard.press(plain(false));
    other.keyboard.release(plain(false));
    for (const light of [true, false]) {
      other.keyboard.press(caps(light));
      other.keyboard.release(caps(light));
    }
    expect(other.sent).toEqual(['+a', '-a', ...press, ...press]);
  });
  it('leaves the page its own shortcuts and keys a BBC Micro lacks', () => {
    const { sent, keyboard } = typing();
    expect(keyboard.press({ code: 'KeyR', key: 'r', metaKey: true })).toBe(false);
    expect(keyboard.press({ code: 'PageDown', key: 'PageDown' })).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('keys on their way to the machine', () => {
  const run = (events: [string, boolean][], frames: number) => {
    const seen: string[] = [];
    let frame = 0;
    const queue = new KeyQueue((key, down) => seen.push(`${frame}${down ? '+' : '-'}${key}`));
    for (const [key, down] of events) queue.add(key, down);
    for (; frame < frames; frame++) queue.next();
    return seen;
  };
  it('holds a press that was over before the next frame', () => {
    expect(run([['enter', true], ['enter', false]], 6)).toEqual(['0+enter', '3-enter']);
  });
  it('keeps the order, so SHIFT from one character never reaches the next', () => {
    expect(run([['shift', true], ['2', true], ['2', false], ['shift', false], ['a', true], ['a', false]], 10))
      .toEqual(['0+shift', '0+2', '3-2', '3-shift', '3+a', '6-a']);
  });
  it('lets a key up for long enough to count as two presses', () => {
    expect(run([['l', true], ['l', false], ['l', true], ['l', false]], 12)).toEqual(['0+l', '3-l', '5+l', '8-l']);
  });
});

describe('a listing the machine can’t run', () => {
  const problem = (source: string) => {
    const built = buildBbcBasic({ buildBasic }, source);
    return 'problem' in built ? built.problem : null;
  };
  it('says which line has the space after PROC', () => {
    expect(problem('10 MODE 1\n20 PROC train')).toMatch(/^Line 20: .*space/i);
  });
  it('counts rows where a line has no number, or has another’s', () => {
    expect(problem('10 MODE 1\nPRINT')).toMatch(/^Row 2 of your listing: /);
    expect(problem('10 CLS\n10 END')).toMatch(/^Row 2 of your listing: line 10 appears twice/);
  });
  it('lets a listing be untidy', () => {
    expect(problem('20 END\n\n10 P."HI"')).toBeNull();
  });
  it('refuses one too long for a Model B', () => {
    const long = Array.from({ length: 200 }, (_, at) => `${at + 1} REM ${'x'.repeat(200)}`).join('\n');
    expect(problem(long)).toMatch(/^Your program is \d+ bytes, more than/);
  });
});

describe('the screen, from memory alone', () => {
  /** A MODE 1 screen with one letter, in a character set that has only an A. */
  const shape = [0x18, 0x24, 0x42, 0x42, 0x7e, 0x42, 0x42, 0];
  const bytes = new Uint8Array(0x10000);
  const memory: Memory = (address, length) => bytes.slice(address, address + length);
  it('finds a letter on a screen that starts part way through its memory', () => {
    bytes.fill(0);
    bytes.set(shape, 0xc000 + ('A'.charCodeAt(0) - 32) * 8);
    bytes[0x355] = 1;
    // The last row of the screen's memory, so row 1 wraps round to the bottom of it.
    bytes.set([0x80, 0x7d], 0x350);
    bytes.set([0, 1, 3, 7], 0x36f);
    shape.forEach((line, row) => {
      bytes[0x3000 + row] = line >> 4;
      bytes[0x3008 + row] = line & 0x0f;
    });
    expect(bbcText(memory)[1].trimEnd()).toBe('A');
    expect(bbcScreen(memory)[1][0]).toEqual({ character: 'A', ink: 1, paper: 0 });
  });
});

describe('ROM files', () => {
  it('knows the ones it needs by what is in them, not by name or size', async () => {
    expect(await identifyBbcRom(new Uint8Array(16384))).toBeUndefined();
    expect(await identifyBbcRom(new Uint8Array(960))).toBeUndefined();
    expect(await identifyBbcRom(new Uint8Array(100))).toBeUndefined();
  });
  it('says what is wrong with another file', () => {
    expect(describeUnknown('holiday.rom', 100, new Uint8Array(100))).toContain('This is 100.');
    expect(describeUnknown('c.rom', 960, new Uint8Array(960))).toContain("isn't the copy these lessons know");
    const other = new Uint8Array(16384);
    expect(describeUnknown('x.rom', 16384, other)).toContain("isn't MOS 1.20 or BASIC II");
    other.set([...'BASIC'].map((letter) => letter.charCodeAt(0)), 9);
    expect(describeUnknown('b.rom', 16384, other)).toContain('different version of BBC BASIC');
  });
});
