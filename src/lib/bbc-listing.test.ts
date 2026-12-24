/** Programs read back out of a BBC Micro. Skips without the ROMs, which hold the keywords; run it locally. */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { bbcRoms, packageFile } from './bbc-roms.node';
import { listProgram, storedProgram } from './bbc-listing';
import { bbcFactory, bbcStrokes, buildBbcBasic, placeBbcProgram, type BbcTools } from './bbc-run';

describe.skipIf(!bbcRoms)('a program read back from the BBC Micro', { timeout: 60_000 }, () => {
  let tools: BbcTools;
  beforeAll(async () => {
    const fleet = await import('@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web.js');
    await fleet.default({ module_or_path: packageFile('@emu198x/player/modules/acorn-bbc-micro/emu198x_fleet_web_bg.wasm') });
    const build198x = await import('@build198x/web');
    await build198x.default({ module_or_path: packageFile('@build198x/web/build198x_web_bg.wasm') });
    tools = { createBbc: bbcFactory(() => new fleet.Fleet('acorn-bbc-micro', 'acorn-bbc-micro-b'), bbcRoms!), buildBasic: build198x.buildBasic };
  });
  const listed = (machine: ReturnType<BbcTools['createBbc']>) => {
    const memory = (address: number, length: number) => machine.readMemory(address, length);
    return listProgram(memory, storedProgram(memory)!);
  };

  it('is the listing that went in, for every program in the course', () => {
    const folder = path.resolve('src/courses/acorn-bbc-micro/meet-bbc-basic');
    const machine = tools.createBbc();
    let seen = 0;
    for (const file of readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => /\/(start|reference|alternative)\.bas$/.test(name))) {
      const source = readFileSync(path.join(folder, file), 'utf8');
      // The stages typed at the prompt have commands, not a program.
      if (!/^\s*\d/.test(source)) continue;
      const built = buildBbcBasic(tools, source);
      if ('problem' in built) throw new Error(`${file}: ${built.problem}`);
      placeBbcProgram(machine, built.program);
      expect(listed(machine), file).toBe(source.split('\n').filter((line) => line.trim()).map((line) => line.trim().replace(/^\d+/, (number) => number.padStart(5))).sort((a, b) => parseInt(a) - parseInt(b)).join('\n') + '\n');
      seen++;
    }
    expect(seen).toBeGreaterThan(40);
    machine.free();
  });

  it('is what was typed, with the shortened keywords in full', () => {
    const machine = tools.createBbc();
    for (const line of ['20 P."A";TIME:GOTO 10', '10 REM PRINT IT', '30 TIME=0:HIMEM=&3000:LOMEM=PAGE+&1000', '40 DATA PRINT,"X"', '50 IF A%=1 THEN 300 ELSE GOSUB 32000']) {
      for (const { down, frames } of bbcStrokes(line, true) as { down: string[]; frames: number }[]) {
        down.forEach((key) => machine.key(key, true));
        for (let frame = 0; frame < frames; frame++) machine.step();
        down.forEach((key) => machine.key(key, false));
      }
    }
    for (let frame = 0; frame < 20; frame++) machine.step();
    expect(listed(machine)).toBe('   10 REM PRINT IT\n   20 PRINT"A";TIME:GOTO 10\n   30 TIME=0:HIMEM=&3000:LOMEM=PAGE+&1000\n   40 DATA PRINT,"X"\n   50 IF A%=1 THEN 300 ELSE GOSUB 32000\n');
    machine.free();
  });
});
