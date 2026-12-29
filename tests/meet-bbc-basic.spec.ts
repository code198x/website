import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

const course = '/systems/bbc-micro/basic/meet-bbc-basic/';
const arc = `${course}a-word-of-your-own/`;
const verdict = (page: Page) => page.locator('.course-stage-verdict');
const status = (page: Page) => page.locator('.basic-stage-status');
const screenText = (page: Page) => page.locator('.basic-stage-transcript pre');
const check = (page: Page) => page.getByRole('button', { name: 'Check', exact: true });
const run = (page: Page) => page.getByRole('button', { name: 'Run', exact: true });

test('without ROM files, a stage opens at its top and can still be read', async ({ page }) => {
  await page.goto(`${arc}say-something/`);
  await expect(page.locator('.basic-stage-firmware')).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('.basic-stage-choose')).not.toBeFocused();
  await expect(page.locator('.sandbox-source')).toHaveCount(0);
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(verdict(page)).toHaveText(/^Nothing has been checked\. The BBC Micro needs your ROM files first/);
});

test('the panel that asks for ROM files leads to the page about them', async ({ page }) => {
  await page.goto(`${arc}say-something/`);
  await page.getByRole('link', { name: 'Which files, and how to add them' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Getting started with the BBC Micro');
  await page.getByRole('link', { name: 'Start Meet BBC BASIC' }).click();
  await expect(page.getByRole('link', { name: 'Get your BBC Micro ready' })).toBeVisible();
});

// The machine itself. CI can't have the ROMs, so these run only where they are.
const folder = process.env.EMU198X_BBC_ROM_DIR ?? path.join(homedir(), '.emu198x/roms/acorn-bbc-micro');
const roms = ['os.rom', 'basic.rom', 'saa5050.rom'].map((file) => path.join(folder, file));

test.describe('with ROM files', () => {
  test.skip(!roms.every(existsSync), "the BBC Micro's ROMs aren't here");
  /** Types on the BBC's own screen, as a learner would, and waits for it to be there. */
  const type = async (page: Page, line: string) => {
    await page.locator('.sandbox-screen').focus();
    for (const character of line) {
      if (character === '"') await page.keyboard.press('Shift+Quote', { delay: 60 });
      else await page.keyboard.press(character === ' ' ? 'Space' : character.toLowerCase(), { delay: 60 });
    }
    if (line) await expect(screenText(page)).toHaveText(new RegExp(`>${line}$`), { timeout: 15_000 });
    await page.keyboard.press('Enter', { delay: 60 });
  };
  const open = async (page: Page, stage: string, part = 'a-word-of-your-own') => {
    await page.goto(`${course}${part}/${stage}/`);
    await page.locator('.basic-stage-files').setInputFiles(roms);
    await page.locator('.sandbox-screen').scrollIntoViewIfNeeded();
  };

  test('commands are typed into the BBC itself, and the check judges that machine', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, 'say-something');
    const press = page.getByRole('button', { name: 'Check', exact: true });
    await expect(status(page)).toHaveText('Select the screen and type.', { timeout: 30_000 });
    await expect(verdict(page)).toBeHidden();
    await press.click();
    await expect(verdict(page)).toHaveText(/^Not yet: Nothing has been typed yet/, { timeout: 30_000 });
    // A mistake, put right, doesn't count.
    for (const line of ['MODE 1', 'COLOR 130']) await type(page, line);
    await expect(screenText(page)).toHaveText(/Mistake\s+>$/, { timeout: 15_000 });
    await press.click();
    await expect(verdict(page)).toContainText('COLOUR is spelt with a U', { timeout: 30_000 });
    for (const line of ['COLOUR 130', 'CLS', 'COLOUR 1', 'PRINT "ADA"']) await type(page, line);
    await expect(screenText(page)).toHaveText(/ADA\s+>$/, { timeout: 15_000 });
    await press.click();
    await expect(verdict(page)).toContainText('Passed: Your name is in red', { timeout: 30_000 });
    // Checking leaves the machine as it was.
    await expect(screenText(page)).toHaveText(/ADA\s+>$/);
    // The picture itself is yellow: red and green lit, blue not.
    const yellow = await page.locator('.sandbox-screen').evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      let lit = 0;
      for (let at = 0; at < data.length; at += 4) if (data[at] > 200 && data[at + 1] > 200 && data[at + 2] < 60) lit++;
      return lit / (data.length / 4);
    });
    expect(yellow).toBeGreaterThan(0.75);
    await page.getByRole('button', { name: 'Start again' }).click();
    await expect(screenText(page)).toHaveText(/BASIC\s+>$/, { timeout: 15_000 });
    await expect(verdict(page)).toBeHidden();
  });

  test('a line typed on the BBC goes into the listing, and a change to the listing goes into the BBC', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, 'stored-lines');
    const listing = page.locator('.sandbox-source');
    const press = page.getByRole('button', { name: 'Check', exact: true });
    await expect(screenText(page)).toHaveText(/WET PAINT\s+Mistake at line 30\s+>$/, { timeout: 30_000 });
    await type(page, '20 PRINT "DO NOT SIT HERE"');
    await expect(listing).toHaveValue('   10 PRINT "WET PAINT"\n   20 PRINT "DO NOT SIT HERE"\n   30 PRITN "THANK YOU"');
    await press.click();
    await expect(verdict(page)).toContainText('Not yet: The BBC Micro stopped and said Mistake at line 30', { timeout: 30_000 });
    await type(page, '30 P."THANK YOU"');
    await expect(listing).toHaveValue(/\n   30 PRINT"THANK YOU"$/);
    await type(page, 'RUN');
    await expect(screenText(page)).toHaveText(/WET PAINT\s+DO NOT SIT HERE\s+THANK YOU\s+>$/, { timeout: 15_000 });
    await press.click();
    await expect(verdict(page)).toContainText('Passed: Three lines, in order', { timeout: 30_000 });
    // Checking leaves the machine alone.
    await expect(screenText(page)).toHaveText(/THANK YOU\s+>$/);

    await listing.fill('10 PRINT "FROM THE BOX"\n20 GOTO 10');
    await page.waitForTimeout(1500);
    await type(page, 'RUN');
    await expect(screenText(page)).toHaveText(/(FROM THE BOX\s+){5}/, { timeout: 15_000 });
    // While it runs, a change waits until it can go in.
    await listing.fill('10 PRINT "ONCE"');
    await expect(status(page)).toHaveText(/^The BBC is busy/, { timeout: 15_000 });
    // Run stops what is going, and a line half typed, and then runs the listing.
    await run(page).click();
    await expect(screenText(page)).toHaveText(/ONCE\s+>$/, { timeout: 15_000 });

    await listing.fill('PRINT');
    await expect(page.locator('.listing-error')).toHaveText(/^This isn't in the BBC yet\./, { timeout: 15_000 });
    await page.getByRole('button', { name: 'Start again' }).click();
    await expect(listing).toHaveValue(/PRITN "THANK YOU"$/);
    await expect(screenText(page)).toHaveText(/Mistake at line 30\s+>$/, { timeout: 15_000 });
    await expect(page.locator('.listing-error')).toBeHidden();
  });

  test('keys pressed while the page is still typing RUN wait their turn', async ({ page }) => {
    await page.goto(`${arc}stored-lines/`);
    await page.locator('.basic-stage-files').setInputFiles(roms);
    // The machine runs only on screen, so this brings the page's RUN and the learner's line together.
    await page.waitForTimeout(3000);
    await page.locator('.sandbox-screen').focus();
    for (const key of ['2', '0', 'Space', 'c', 'l', 's', 'Enter']) await page.keyboard.press(key, { delay: 40 });
    await expect(page.locator('.sandbox-source')).toHaveValue(/\n   20 CLS\n/, { timeout: 15_000 });
    await expect(screenText(page)).toHaveText(/>RUN\s+WET PAINT\s+Mistake at line 30\s+>20 CLS\s+>$/);
  });

  test('Run brings the screen back into view from under a long listing', async ({ page }) => {
    await open(page, 'ten-coins', 'shove');
    await expect(status(page)).toHaveText(/^Running/, { timeout: 30_000 });
    await run(page).scrollIntoViewIfNeeded();
    await run(page).click();
    await expect(page.locator('.sandbox-screen')).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator('.sandbox-screen')).toBeFocused();
    await expect(screenText(page)).toContainText('Player 1: press a key to shove', { timeout: 15_000 });
  });

  test('a new word can be typed on the screen, small letters and all', async ({ page }) => {
    await open(page, 'name-a-job');
    await expect(screenText(page)).toContainText('THANK YOU', { timeout: 30_000 });
    const typeSign = async () => {
      await page.locator('.sandbox-screen').focus();
      for (const letter of 'PROC') await page.keyboard.press(`Shift+Key${letter}`, { delay: 90 });
      for (const letter of 'sign') await page.keyboard.press(letter, { delay: 90 });
      await page.keyboard.press('Enter', { delay: 90 });
    };
    await page.locator('.sandbox-screen').focus();
    await page.keyboard.press('CapsLock');
    await typeSign();
    await expect(screenText(page)).toContainText('>PROCsign\n\nNo such FN/PROC', { timeout: 30_000 });
    await page.locator('.sandbox-source').fill('10 PROCsign\n20 PROCsign\n30 END\n40 DEF PROCsign\n50 PRINT "WET PAINT"\n60 ENDPROC');
    await run(page).click();
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed', { timeout: 30_000 });
    await expect(screenText(page)).toHaveText(/(WET PAINT\s+){2}>$/, { timeout: 30_000 });
    // It is the same machine, so its CAPS LOCK is still off.
    await typeSign();
    await expect(screenText(page)).toContainText('>PROCsign\nWET PAINT', { timeout: 30_000 });
  });

  test('a saved program comes back after the machine is switched off', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, 'keep-it');
    const memory = page.locator('.recorder-memory-holds');
    const tape = page.locator('.recorder-label');
    const recorder = page.locator('.recorder-doing');
    const press = (name: string) => page.getByRole('button', { name, exact: true }).click();
    await expect(status(page)).toHaveText('Select the screen and type.', { timeout: 30_000 });
    await expect(memory).toHaveText('Your program');
    await type(page, 'SAVE "SIGN"');
    await expect(status(page)).toHaveText(/Press Record, then RETURN/, { timeout: 15_000 });
    await press('Record');
    // Pressing a button gives the screen the keyboard back.
    await expect(page.locator('.sandbox-screen')).toBeFocused();
    await expect(tape).toHaveText('Blank');
    await page.keyboard.press('Enter', { delay: 60 });
    await expect(recorder).toHaveText('Recording', { timeout: 15_000 });
    await expect(status(page)).toHaveText(/^Saved/, { timeout: 30_000 });
    await expect(tape).toHaveText('SIGN');
    await press('Check');
    await expect(verdict(page)).toContainText('still in the memory too', { timeout: 30_000 });
    await press('Switch off');
    await expect(memory).toHaveText('Switched off');
    await press('Check');
    await expect(verdict(page)).toContainText("isn't switched on");
    await press('Switch on');
    await expect(memory).toHaveText('Empty');
    await expect(tape).toHaveText('SIGN');
    await type(page, 'CHAIN "SIGN"');
    await press('Play');
    await expect(status(page)).toHaveText(/^The tape has gone past your program/, { timeout: 15_000 });
    await press('Wind back');
    await expect(status(page)).toHaveText(/isn't playing/, { timeout: 15_000 });
    await press('Play');
    await expect(recorder).toHaveText('Playing');
    await expect(memory).toHaveText('Your program', { timeout: 30_000 });
    await expect(screenText(page)).toHaveText(/Loading[\s\S]*(WET PAINT[\s\S]*){2}>$/, { timeout: 15_000 });
    await press('Check');
    await expect(verdict(page)).toContainText('Passed: Your sign was saved', { timeout: 30_000 });
  });

  test('a question is answered on the screen, and the check gives answers of its own', async ({ page }) => {
    await open(page, 'how-many', 'night-train');
    await page.locator('.sandbox-source').fill(readFileSync(path.resolve('src/courses/acorn-bbc-micro/meet-bbc-basic/how-many/reference.bas'), 'utf8').replace('40 PROCengine', '40 PROCengine:REM mine'));
    await run(page).click();
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed: The check ran your program three times', { timeout: 30_000 });
    await expect(screenText(page)).toHaveText(/How many carriages\?$/, { timeout: 30_000 });
    await page.locator('.sandbox-screen').focus();
    await page.keyboard.press('2', { delay: 90 });
    await page.keyboard.press('Enter', { delay: 90 });
    // The engine and two carriages: three pairs of wheels.
    await expect(screenText(page)).toHaveText(/How many carriages\?2\s+O   O   O   O   O   O\s+={40}/, { timeout: 30_000 });
  });

  test('the finished game of Shove takes a coin from each player', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, 'knock-and-clatter', 'shove');
    await page.locator('.sandbox-source').fill(readFileSync(path.resolve('src/courses/acorn-bbc-micro/meet-bbc-basic/knock-and-clatter/reference.bas'), 'utf8'));
    await run(page).click();
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed: Five beds', { timeout: 40_000 });
    for (const player of [1, 2]) {
      await expect(screenText(page)).toContainText(`Player ${player}: press a key to shove`, { timeout: 40_000 });
      await page.locator('.sandbox-screen').focus();
      await page.keyboard.press('Space', { delay: 90 });
      await expect(screenText(page)).toContainText(/Bed \d!|No score|Off the end/, { timeout: 30_000 });
    }
  });

  test('the finished game is silent until Sound is ticked, and then can be heard', async ({ page }) => {
    test.setTimeout(90_000);
    // Listens to whatever the page sends to the speakers.
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
      AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
        if (to === this.context.destination) {
          const ear = new AnalyserNode(this.context, { fftSize: 2048 });
          connect.call(this, ear);
          Object.assign(window, { ear });
        }
        return connect.call(this, to);
      } as typeof AudioNode.prototype.connect;
    });
    const loudness = () => page.evaluate(() => {
      const { ear } = window as unknown as { ear?: AnalyserNode };
      if (!ear) return 0;
      const samples = new Float32Array(ear.fftSize);
      ear.getFloatTimeDomainData(samples);
      return Math.max(...samples) - Math.min(...samples);
    });
    await open(page, 'knock-and-clatter', 'shove');
    await page.locator('.sandbox-source').fill('10 REPEAT:SOUND 1,-15,100,20:UNTIL FALSE');
    await run(page).click();
    await expect(status(page)).toHaveText(/^Running/, { timeout: 30_000 });
    expect(await loudness()).toBe(0);
    const sound = page.getByLabel('Sound', { exact: true });
    await sound.check();
    await expect.poll(loudness, { timeout: 15_000 }).toBeGreaterThan(0.02);
    await sound.uncheck();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { ear: AnalyserNode }).ear.context.state)).toBe('closed');
  });

  test('a press while the machine is still starting runs the new listing, not the old one', async ({ page }) => {
    await page.goto(`${arc}name-a-job/`);
    // Written and pressed the moment the first run starts, before it can finish.
    await page.evaluate(() => {
      const status = document.querySelector('.basic-stage-status')!;
      const watch = new MutationObserver(() => {
        if (!status.textContent!.startsWith('Starting')) return;
        watch.disconnect();
        const source = document.querySelector<HTMLTextAreaElement>('.sandbox-source')!;
        source.value = '10 PRINT "THE NEW ONE"';
        source.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector<HTMLButtonElement>('.course-stage-run')!.click();
        document.querySelector<HTMLButtonElement>('.course-stage-check')!.click();
      });
      watch.observe(status, { childList: true });
    });
    await page.locator('.basic-stage-files').setInputFiles(roms);
    await page.locator('.sandbox-screen').scrollIntoViewIfNeeded();
    await expect(verdict(page)).toContainText("didn't show the sign", { timeout: 30_000 });
    await expect(screenText(page)).toContainText('THE NEW ONE', { timeout: 15_000 });
  });
});
