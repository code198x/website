/**
 * The BBC Micro's checks on the real MOS 1.20 and BASIC II: what a program
 * did read back, answers typed at INPUT, and the faults a learner meets.
 *
 * Skips without the ROMs, which CI can't have; run it locally before changing
 * anything under a BBC check. What doesn't need them is in bbc-stage-parts.test.ts.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bbcRoms, packageFile } from './bbc-roms.node';
import { buildBbcBasic, bbcFactory, runBbcStage, type BbcTools } from './bbc-run';
import { BbcSession } from './bbc-session';
import { bbcCheck, pass, type BbcCheck, type BbcStageMachine } from './course-check';

vi.setConfig({ testTimeout: 60_000 });

describe.skipIf(!bbcRoms)('a BBC BASIC program on the real ROMs', () => {
  let tools: BbcTools;
  beforeAll(async () => {
    const fleet = await import('@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js');
    await fleet.default({ module_or_path: packageFile('@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web_bg.wasm') });
    const build198x = await import('@build198x/web');
    await build198x.default({ module_or_path: packageFile('@build198x/web/build198x_web_bg.wasm') });
    tools = {
      createBbc: bbcFactory(() => new fleet.Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), bbcRoms!),
      buildBasic: build198x.buildBasic,
    };
  });

  /** Runs a listing and hands back what a check read. The machine is freed afterwards, so it is read during. */
  function seen<T>(source: string, run: Partial<BbcCheck['run']>, read: (machine: BbcStageMachine) => T) {
    let reading: T | undefined;
    const result = runBbcStage(tools, source, bbcCheck({
      run: { frames: 50, ...run },
      test(machine) {
        reading = read(machine);
        return pass('read');
      },
    }));
    return { result, reading };
  }

  describe('typed into by a learner', () => {
    const start = () => {
      const session = new BbcSession(tools.createBbc);
      const press = (...keys: string[]) => {
        for (const key of keys) {
          session.key(key, true);
          for (let frame = 0; frame < 3; frame++) session.step();
          session.key(key, false);
          for (let frame = 0; frame < 3; frame++) session.step();
        }
      };
      return { session, press };
    };

    it('notes each line as it stood at RETURN, and only the errors it gave', () => {
      const { session, press } = start();
      press('c', 'l', 's', 'x', 'delete', 'enter');
      press('enter');
      press('p', 'q', 'enter');
      press('c', 'l', 's', 'enter');
      expect(session.typed).toEqual([{ line: 'CLS' }, { line: 'PQ', error: 'Mistake' }, { line: 'CLS' }]);
      session.machine.free();
    });

    it('keeps what was typed while the last line was still going', () => {
      const built = buildBbcBasic(tools, '10 FOR I%=1 TO 1500:NEXT');
      if (!('program' in built)) throw new Error('the program should build');
      // Each delay lands the letters at a different moment as the prompt comes back.
      for (let delay = 0; delay < 8; delay++) {
        const session = new BbcSession(tools.createBbc, built.program);
        const press = (...keys: string[]) => {
          for (const key of keys) {
            session.key(key, true);
            for (let frame = 0; frame < 3; frame++) session.step();
            session.key(key, false);
            for (let frame = 0; frame < 2; frame++) session.step();
          }
        };
        press('r', 'u', 'n', 'enter');
        for (let frame = 0; frame < delay; frame++) session.step();
        expect(session.atPrompt, `the program should still be going ${delay} frames on`).toBe(false);
        press('c', 'o', 'l', 'o', 'r', '1', 'enter');
        for (let frame = 0; frame < 20; frame++) session.step();
        expect(session.typed, `${delay} frames after RETURN`).toEqual([{ line: 'RUN' }, { line: 'COLOR1', error: 'Mistake' }]);
        session.machine.free();
      }
    });

    it('reads a line that runs over the edge of the screen, and drops one given up with Escape', () => {
      const { session, press } = start();
      press('c', 'l', 's', 'escape');
      press('r', 'e', 'm', ...Array<string>(50).fill('a'), 'delete', 'delete', 'enter');
      expect(session.typed).toEqual([{ line: `REM${'A'.repeat(48)}` }]);
      session.machine.free();
    });

    it('counts a line as busy until the prompt is back', () => {
      const { session, press } = start();
      press('c', 'h', 'a', 'i', 'n');
      session.key('shift', true);
      press('2', '2');
      session.key('shift', false);
      press('enter');
      expect(session.snapshot().typed).toEqual([{ line: 'CHAIN""', busy: true }]);
      press('escape');
      for (let frame = 0; frame < 20; frame++) session.step();
      expect(session.snapshot().typed).toEqual([{ line: 'CHAIN""', error: 'Escape' }]);
      session.machine.free();
    });
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7])('reads text off the screen in MODE %i', (mode) => {
    const { reading } = seen(`10 MODE ${mode}\n20 PRINT "First"\n30 PRINT TAB(3,9);"Hello, 198x!"`, {}, (machine) => [machine.mode(), machine.screenText()] as const);
    const [found, text] = reading!;
    expect(found).toBe(mode);
    expect(text).toHaveLength([3, 6, 7].includes(mode) ? 25 : 32);
    expect(text[0].trimEnd()).toBe('First');
    expect(text[9].slice(0, 15)).toBe('   Hello, 198x!');
  });

  it('runs a program again on the same machine, with other answers', () => {
    const source = '10 INPUT n%\n20 IF n%=9 THEN PRINT nothing\n30 PRINT n%*2;" ";RND(1000)';
    const look = (machine: BbcStageMachine) => machine.moments().map((moment) => [moment.variable('n%'), moment.report()?.message, moment.screenText().findLast((line) => /^ +\d+ \d+/.test(line))?.trim()] as const);
    const three = seen(source, { answers: ['3'], again: [['4'], ['3']] }, look).reading!;
    expect(three.map(([n]) => n)).toEqual([3, 4, 3]);
    expect(three.map(([, , line]) => line?.split(' ')[0])).toEqual(['6', '8', '6']);
    // The machine isn't restarted, so its random numbers carry on.
    expect(three[2][2]).not.toBe(three[0][2]);
    // A run that stops with an error is the last.
    const stopped = seen(source, { answers: ['9'], again: [['4']] }, look).reading!;
    expect(stopped.map(([n, message]) => [n, message])).toEqual([[9, 'No such variable']]);
  });

  it('keeps the machine as each command left it', () => {
    const { reading } = seen('10 PRINT "ONE"', { commands: ['CLS', 'PRINT "TWO"'] }, (machine) => machine.moments().map((moment) => ['ONE', 'TWO'].map((word) => moment.screenText().some((line) => line.startsWith(word)))));
    expect(reading).toEqual([[true, false], [false, false], [false, true]]);
  });

  it('still reads the screen once it has scrolled', () => {
    for (const mode of [1, 4, 6, 7]) {
      const { reading } = seen(`10 MODE ${mode}\n20 FOR n%=1 TO 50:PRINT "Line ";n%:NEXT`, { frames: 120 }, (machine) => machine.screenText());
      const lines = reading!.map((line) => line.trimEnd());
      const last = lines.indexOf('Line 50');
      expect(last, `MODE ${mode}`).toBeGreaterThan(10);
      expect(lines[last - 1]).toBe('Line 49');
      expect(lines[0]).toMatch(/^Line \d+$/);
    }
  });

  it('reads the colours of a cell, after VDU 19 too', () => {
    const { reading } = seen('10 MODE 1\n20 COLOUR 1:COLOUR 130\n30 PRINT TAB(2,3);"A ";\n40 VDU 19,1,4,0,0,0', {}, (machine) => [machine.cell(3, 2), machine.cell(3, 3), machine.cell(10, 10)]);
    expect(reading).toEqual([
      { character: 'A', ink: 4, paper: 3 },
      { character: ' ', ink: undefined, paper: 3 },
      { character: ' ', ink: undefined, paper: 0 },
    ]);
    const sixteen = seen('10 MODE 2\n20 COLOUR 5:COLOUR 134\n30 PRINT TAB(1,1);"Z";', {}, (machine) => machine.cell(1, 1));
    expect(sixteen.reading).toEqual({ character: 'Z', ink: 5, paper: 6 });
  });

  it('knows a shape the program made from one it cannot name', () => {
    const { reading } = seen('10 MODE 1\n20 VDU 23,240,60,126,255,255,255,255,126,60\n30 PRINT TAB(0,0);CHR$(240);\n40 GCOL 0,1:PLOT 69,100,100', {}, (machine) => machine.screenText());
    expect(reading![0][0]).toBe(String.fromCharCode(240));
    expect(reading!.join('')).toContain('�');
  });

  it('reads every kind of variable', () => {
    const { reading } = seen('10 n%=-70000:score=3.25:small=-0.1:n$="Grace":e$="":A%=42:carriages%=3:car%=9:zero=0', {}, (machine) =>
      ['n%', 'score', 'small', 'n$', 'e$', 'A%', 'carriages%', 'car%', 'zero', 'missing', 'carr%'].map((name) => machine.variable(name)));
    const [n, score, small, name, empty, resident, carriages, car, zero, missing, part] = reading!;
    expect([n, score, name, empty, resident, carriages, car, zero, missing, part]).toEqual([-70000, 3.25, 'Grace', '', 42, 3, 9, 0, undefined, undefined]);
    expect(small).toBeCloseTo(-0.1, 8);
  });

  it('types each answer at its own INPUT, in capitals and small letters, with Caps Lock left as it was', () => {
    const { result, reading } = seen(
      '10 INPUT "Name",n$\n20 TIME=0:REPEAT:UNTIL TIME>60\n30 INPUT "Age",a%\n40 INPUT LINE t$',
      { frames: 100, answers: ['Grace Hopper', '42', 'A "b" (c)=d; e:f? 10%*2+1_x'] },
      (machine) => [machine.variable('n$'), machine.variable('a%'), machine.variable('t$'), machine.byte(0x25a)],
    );
    expect(result).toEqual({ passed: true, message: 'read' });
    expect(reading).toEqual(['Grace Hopper', 42, 'A "b" (c)=d; e:f? 10%*2+1_x', 0x20]);
  });

  it('says so when the program asks too few times, or not at all', () => {
    expect(seen('10 PRINT "Hi"', { answers: ['3'] }, () => 0).result.message).toBe("This stage types an answer when your program asks with INPUT, but your program didn't ask.");
    expect(seen('10 INPUT a\n20 PRINT b', { answers: ['3', '4'] }, () => 0).result.message)
      .toBe('This stage has 2 answers to type, but your program asked with INPUT only once. It stopped with No such variable at line 20.');
  });

  it('waits for the next INPUT rather than typing ahead into the keyboard queue', () => {
    // One question, then a program that never stops: the first INPUT must not count twice.
    expect(seen('10 INPUT a\n20 GOTO 20', { answers: ['3', '4'] }, () => 0).result.message)
      .toBe('This stage has 2 answers to type, but your program asked with INPUT only once.');
    // *FX 15,1 throws away anything typed before the second question.
    const { reading } = seen('10 INPUT a%\n20 TIME=0:REPEAT UNTIL TIME>60\n30 *FX 15,1\n40 INPUT b%', { frames: 60, answers: ['3', '4'] }, (machine) => [machine.variable('a%'), machine.variable('b%')]);
    expect(reading).toEqual([3, 4]);
  });

  it('tells a finished program from a running one and a stopped one', () => {
    const ending = (source: string) => seen(source, {}, (machine) => [machine.running(), machine.report()]).reading;
    expect(ending('10 PRINT "Hi"')).toEqual([false, undefined]);
    expect(ending('10 GOTO 10')).toEqual([true, undefined]);
    expect(ending('10 INPUT a')).toEqual([true, undefined]);
    expect(ending('10 PROCtrain')).toEqual([false, { code: 29, message: 'No such FN/PROC', line: 10 }]);
    expect(ending('10 CLS\n20 PRONT "Hi"')).toEqual([false, { code: 4, message: 'Mistake', line: 20 }]);
    expect(ending('10 MODE 1\n20 PROCa\n30 END\n40 DEF PROCa\n50 NEXT\n60 ENDPROC')).toEqual([false, { code: 32, message: 'No FOR', line: 50 }]);
  });

  it('types commands at the prompt once the program has finished', () => {
    const { reading } = seen('10 CLS\n20 END\n30 DEF PROCsign\n40 PRINT "FISH"\n50 ENDPROC', { commands: ['PROCsign', 'PROCsign'] }, (machine) =>
      machine.screenText().filter((line) => line.trimEnd() === 'FISH').length);
    expect(reading).toBe(2);
    expect(seen('10 GOTO 10', { commands: ['PROCsign'] }, () => 0).result.message).toContain('still running');
  });

  it('holds keys on the frames a check gives', () => {
    const { reading } = seen('10 REPEAT:k%=INKEY(1):IF k%>0 THEN last%=k%\n20 UNTIL FALSE', { frames: 60, keys: [{ key: 'P', at: 20, frames: 10 }] }, (machine) => machine.variable('last%'));
    expect(reading).toBe('P'.charCodeAt(0));
  });

  it('hears which channel played what', () => {
    const { reading } = seen('10 SOUND 1,-15,53,10\n20 SOUND 1,-10,101,5\n30 SOUND 0,-12,4,10', { frames: 80 }, (machine) => machine.sound());
    const notes = reading!.map(({ channel, loudness, pitch }) => ({ channel, loudness, pitch }));
    expect(notes).toEqual(expect.arrayContaining([
      { channel: 1, loudness: 15, pitch: 53 }, { channel: 1, loudness: 10, pitch: 101 }, { channel: 0, loudness: 12, pitch: 4 },
    ]));
    expect(notes).toHaveLength(3);
    const second = reading!.find((note) => note.pitch === 101)!;
    expect(second.frames).toBeGreaterThanOrEqual(11);
    expect(second.frames).toBeLessThanOrEqual(14);
  });

  it("puts a check's own lines in front, and uses its procedure instead of the program's", () => {
    const before = '    0 DEF PROCthrow:throw%=6:ENDPROC';
    const source = '10 PROCthrow\n20 END\n30 DEF PROCthrow\n40 throw%=1\n50 ENDPROC';
    expect(seen(source, { before }, (machine) => machine.variable('throw%')).reading).toBe(6);
    expect(seen(source, {}, (machine) => machine.variable('throw%')).reading).toBe(1);
    expect(seen('5 PROCthrow', { before }, () => 0).result.message).toContain('Start your program at line 10');
  });

  it('films a run, a moment every so many frames', () => {
    const { reading } = seen('10 CLS\n20 FOR n%=1 TO 9\n30 TIME=0\n40 REPEAT UNTIL TIME>=20\n50 NEXT', { frames: 60, film: 20 }, (machine) =>
      machine.film().map((then) => Number(then.variable('n%'))));
    expect(reading).toHaveLength(3);
    expect(reading![0]).toBeLessThan(reading![1]);
    expect(reading![1]).toBeLessThan(reading![2]);
  });

  it('hears what each typed command played, apart from the run', () => {
    const { reading } = seen('10 END\n20 DEF PROCping(p%)\n30 SOUND 1,-15,p%,2\n40 TIME=0\n50 REPEAT UNTIL TIME>=30\n60 ENDPROC', { commands: ['PROCping(50)', 'PROCping(90)'] }, (machine) =>
      machine.moments().map((then) => then.sound().map(({ pitch }) => pitch)));
    expect(reading).toEqual([[], [50], [90]]);
  });

  it('takes a listing however it is laid out, and in any order', () => {
    const { reading } = seen('20 b%=a%+1\n\n  10 a%=1\n   30 P."done"', {}, (machine) => [machine.variable('b%'), machine.screenText().some((line) => line.startsWith('done'))]);
    expect(reading).toEqual([2, true]);
  });

  it('stops a listing with a space after PROC, or a line it cannot store, before running it', () => {
    expect(seen('10 MODE 1\n20 PROC train', {}, () => 0).result.message).toMatch(/^The BBC Micro can't run your listing yet. Line 20: /);
    expect(seen('10 MODE 1\nPRINT', {}, () => 0).result.message).toMatch(/^The BBC Micro can't run your listing yet. Row 2 of your listing: /);
  });
});
