import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

const course = '/catalogue/course/meet-bbc-basic/';
const arc = `${course}a-word-of-your-own/`;
const verdict = (page: Page) => page.locator('.course-stage-verdict');
const status = (page: Page) => page.locator('.basic-stage-status');
const screenText = (page: Page) => page.locator('.basic-stage-transcript pre');
const check = (page: Page) => page.getByRole('button', { name: 'Run and check' });

test('without ROM files, a stage opens at its top and can still be read', async ({ page }) => {
  await page.goto(`${arc}say-something/`);
  await expect(page.locator('.basic-stage-firmware')).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('.basic-stage-choose')).not.toBeFocused();
  await expect(page.getByRole('textbox', { name: 'What to type at the prompt' })).toHaveValue(/^MODE 1\nCOLOUR 1\n/);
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
  const open = async (page: Page, stage: string, part = 'a-word-of-your-own') => {
    await page.goto(`${course}${part}/${stage}/`);
    await page.locator('.basic-stage-files').setInputFiles(roms);
    await page.locator('.sandbox-screen').scrollIntoViewIfNeeded();
  };

  test('choosing the ROM files starts the run the page couldn\u2019t make on arrival, unmarked', async ({ page }) => {
    await open(page, 'say-something');
    await expect(status(page)).toHaveText('Your lines are typed. Select the screen to type more.', { timeout: 30_000 });
    await expect(screenText(page)).toContainText('WET PAINT');
    await expect(verdict(page)).toBeHidden();
    await page.locator('.sandbox-source').fill('MODE 1\nCOLOUR 130\nCLS\nCOLOUR 1\nPRINT "ADA"');
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed: Your name is in red', { timeout: 30_000 });
    await expect(status(page)).toHaveText(/^Your lines are typed/, { timeout: 30_000 });
    // The picture itself is yellow: red and green lit, blue not.
    const yellow = await page.locator('.sandbox-screen').evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      let lit = 0;
      for (let at = 0; at < data.length; at += 4) if (data[at] > 200 && data[at + 1] > 200 && data[at + 2] < 60) lit++;
      return lit / (data.length / 4);
    });
    expect(yellow).toBeGreaterThan(0.75);
  });

  test('a new word can be typed on the screen, small letters and all', async ({ page }) => {
    await open(page, 'name-a-job');
    await expect(screenText(page)).toContainText('THANK YOU', { timeout: 30_000 });
    const type = async () => {
      await page.locator('.sandbox-screen').focus();
      await page.keyboard.press('CapsLock');
      for (const letter of 'PROC') await page.keyboard.press(`Shift+Key${letter}`, { delay: 90 });
      for (const letter of 'sign') await page.keyboard.press(letter, { delay: 90 });
      await page.keyboard.press('Enter', { delay: 90 });
    };
    await type();
    await expect(screenText(page)).toContainText('>PROCsign\n\nNo such FN/PROC', { timeout: 30_000 });
    await page.locator('.sandbox-source').fill('10 PROCsign\n20 PROCsign\n30 END\n40 DEF PROCsign\n50 PRINT "WET PAINT"\n60 ENDPROC');
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed', { timeout: 30_000 });
    await expect(screenText(page)).toHaveText(/(WET PAINT\s+){2}>$/, { timeout: 30_000 });
    await type();
    await expect(screenText(page)).toContainText('>PROCsign\nWET PAINT', { timeout: 30_000 });
  });

  test('a saved program comes back after the machine is switched off', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, 'keep-it');
    await page.locator('.sandbox-source').fill('SAVE "SIGN"\nCHAIN "SIGN"');
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed: Your sign was saved', { timeout: 30_000 });
    const memory = page.locator('.recorder-memory-holds');
    const tape = page.locator('.recorder-label');
    const recorder = page.locator('.recorder-doing');
    await expect(recorder).toHaveText('Recording', { timeout: 30_000 });
    await expect(status(page)).toHaveText(/^Recording/);
    await expect(tape).toHaveText('Blank');
    await expect(recorder).toHaveText('Winding back', { timeout: 30_000 });
    await expect(tape).toHaveText('SIGN');
    await expect(memory).toHaveText('Switched off', { timeout: 30_000 });
    await expect(memory).toHaveText('Empty', { timeout: 30_000 });
    await expect(recorder).toHaveText('Playing', { timeout: 30_000 });
    await expect(memory).toHaveText('Your program', { timeout: 30_000 });
    await expect(status(page)).toHaveText(/^Your lines are typed/, { timeout: 30_000 });
    await expect(screenText(page)).toHaveText(/CHAIN "SIGN"[\s\S]*Loading[\s\S]*(WET PAINT[\s\S]*){2}>$/);
    await page.getByRole('button', { name: 'Switch off and on' }).click();
    await expect(memory).toHaveText('Empty', { timeout: 30_000 });
    await expect(tape).toHaveText('SIGN');
  });

  test('a question is answered on the screen, and the check gives answers of its own', async ({ page }) => {
    await open(page, 'how-many', 'night-train');
    await page.locator('.sandbox-source').fill(readFileSync(path.resolve('src/courses/acorn-bbc-micro/meet-bbc-basic/how-many/reference.bas'), 'utf8').replace('40 PROCengine', '40 PROCengine:REM mine'));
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
    await check(page).click();
    await expect(verdict(page)).toContainText('Passed: Five beds', { timeout: 40_000 });
    for (const player of [1, 2]) {
      await expect(screenText(page)).toContainText(`Player ${player}: press a key to shove`, { timeout: 40_000 });
      await page.locator('.sandbox-screen').focus();
      await page.keyboard.press('Space', { delay: 90 });
      await expect(screenText(page)).toContainText(/Bed \d!|No score|Off the end/, { timeout: 30_000 });
    }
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
