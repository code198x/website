import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

const preview = '/catalogue/course-stage/';
const stage = (page: Page, name: string) => page.locator(`.course-stage[data-stage="${name}"]`);
const job = (page: Page) => stage(page, 'name-a-job');
const train = (page: Page) => stage(page, 'three-carriages');
const result = (page: Page) => train(page).locator('.course-stage-result');
const check = (page: Page) => train(page).getByRole('button', { name: 'Check', exact: true });
const run = (page: Page) => train(page).getByRole('button', { name: 'Run', exact: true });

test.describe('without ROM files', () => {
  test('a stage asks for them where the screen will be, and marks nothing wrong', async ({ page }) => {
    await page.goto(preview);
    await expect(train(page).locator('.basic-stage-firmware')).toBeVisible();
    await expect(train(page).locator('.sandbox-screen')).toBeHidden();
    await expect(check(page)).toBeEnabled();
    await check(page).click();
    await expect(result(page)).toContainText("Your program hasn't been checked");
    await expect(result(page)).not.toContainText('Not yet');
    await expect(train(page).getByRole('button', { name: 'Choose ROM files' })).toBeFocused();
    // The lesson still works as reading: the listing, its hints and its answer are all there.
    await expect(train(page).locator('.sandbox-source')).toHaveValue(/PROCcarriage/);
  });

  test('a file that is not one of them is refused with the reason', async ({ page }) => {
    await page.goto(preview);
    await train(page).locator('.basic-stage-files').setInputFiles([
      { name: 'holiday.rom', mimeType: 'application/octet-stream', buffer: Buffer.alloc(100) },
      { name: 'other.rom', mimeType: 'application/octet-stream', buffer: Buffer.alloc(16384) },
    ]);
    const problem = train(page).locator('.basic-stage-firmware-problem');
    await expect(problem).toContainText("holiday.rom isn't one of the three ROM files");
    await expect(problem).toContainText("other.rom isn't MOS 1.20 or BASIC II");
    await expect(train(page).locator('.basic-stage-firmware')).toBeVisible();
  });
});

// The machine itself. CI can't have the ROMs, so these run only where they are.
const folder = process.env.EMU198X_BBC_ROM_DIR ?? path.join(homedir(), '.emu198x/roms/acorn-bbc-micro');
const roms = ['os.rom', 'basic.rom', 'saa5050.rom'].map((file) => path.join(folder, file));

test.describe('with ROM files', () => {
  test.skip(!roms.every(existsSync), "the BBC Micro's ROMs aren't here");
  const screenText = (page: Page) => train(page).locator('.basic-stage-transcript pre');
  const choose = async (page: Page) => {
    await page.goto(preview);
    await train(page).locator('.basic-stage-files').setInputFiles(roms);
    await expect(train(page).locator('.sandbox-screen')).toBeVisible();
  };

  test('finds the fault, passes the mended program, and runs both where the learner can see', async ({ page }) => {
    await choose(page);
    await run(page).click();
    await check(page).click();
    await expect(result(page)).toContainText('Not yet: It was asked for 3 carriages, and drew 1.', { timeout: 30_000 });
    await expect(screenText(page)).toContainText('How many carriages', { timeout: 30_000 });
    // The picture follows the text a moment behind.
    await page.waitForTimeout(500);

    const source = train(page).locator('.sandbox-source');
    await source.fill((await source.inputValue()).replace(/(PROCcarriage\(x%,y%\)\n)/, '$1205 LOCAL n%\n'));
    await check(page).click();
    await expect(result(page)).toContainText('Passed: It was asked for 3 carriages, and drew 3', { timeout: 30_000 });
    // Beside the pass is the screen from before the change, which had the question on it.
    const colours = await train(page).locator('.course-stage-before canvas').evaluate((canvas: HTMLCanvasElement) => new Set(new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.buffer)).size);
    expect(colours).toBeGreaterThan(1);
  });

  test('a program that never sets a mode shows its text, in the MODE 7 the machine starts in', async ({ page }) => {
    await page.goto(preview);
    const files = job(page).locator('.basic-stage-files');
    // Without the teletext chip's characters that text would be invisible, so the machine waits for them.
    await files.setInputFiles(roms.slice(0, 2));
    await expect(job(page).locator('.basic-stage-status')).toHaveText('Still needed: SAA5050 characters.');
    await expect(job(page).locator('.sandbox-screen')).toBeHidden();
    await files.setInputFiles(roms[2]);
    await job(page).getByRole('button', { name: 'Run', exact: true }).click();
    await job(page).getByRole('button', { name: 'Check', exact: true }).click();
    await expect(job(page).locator('.basic-stage-transcript pre')).toContainText('WET PAINT', { timeout: 30_000 });
    // The picture itself, not the machine's memory: lit dots along the top row, where the sign is.
    await expect.poll(() => job(page).locator('.sandbox-screen').evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, Math.round(canvas.height / 25));
      return data.filter((value, at) => at % 4 === 0 && value > 128).length;
    })).toBeGreaterThan(200);
    await expect(job(page).locator('.course-stage-result')).toContainText('Not yet: Your program showed WET PAINT once. It should show it twice, by using PROCsign twice.', { timeout: 30_000 });
  });

  test('the learner can answer the program by typing on the screen', async ({ page, isMobile }) => {
    await choose(page);
    await run(page).click();
    await expect(screenText(page)).toContainText('How many carriages', { timeout: 30_000 });
    if (isMobile) {
      await train(page).getByText('Typing on a phone or tablet').click();
      await train(page).locator('.basic-stage-line input').fill('2');
      await train(page).getByRole('button', { name: 'Send' }).click();
    } else {
      await train(page).locator('.sandbox-screen').focus();
      await page.keyboard.press('2', { delay: 100 });
      await page.keyboard.press('Enter', { delay: 100 });
    }
    await expect(screenText(page)).toContainText('O   O', { timeout: 30_000 });
  });

  test('the files serve every stage on the page, last to the next visit, and can be forgotten', async ({ page }) => {
    await page.goto(preview);
    await train(page).getByRole('button', { name: 'Choose ROM files' }).focus();
    await train(page).locator('.basic-stage-files').setInputFiles(roms);
    await expect(train(page).locator('.sandbox-screen')).toBeFocused();
    await expect(job(page).locator('.sandbox-screen')).toBeVisible();
    await page.reload();
    await expect(train(page).locator('.sandbox-screen')).toBeVisible();
    await train(page).locator('.basic-stage-roms summary').click();
    await train(page).getByRole('button', { name: 'Forget them' }).click();
    await expect(train(page).locator('.basic-stage-firmware')).toBeVisible();
    await expect(train(page).getByRole('button', { name: 'Choose ROM files' })).toBeFocused();
    await expect(job(page).locator('.basic-stage-firmware')).toBeVisible();
    await page.reload();
    await expect(train(page).locator('.basic-stage-firmware')).toBeVisible();
  });

  test('a space after PROC is caught before the program runs, beside the listing and in the verdict', async ({ page }) => {
    await choose(page);
    await job(page).locator('.sandbox-source').fill('10 CLS\n20 PROC sign');
    await job(page).getByRole('button', { name: 'Run', exact: true }).click();
    await job(page).getByRole('button', { name: 'Check', exact: true }).click();
    await expect(job(page).locator('.course-stage-result')).toContainText('Not yet: The BBC Micro can\'t run your listing yet. Line 20:', { timeout: 30_000 });
    await expect(job(page).locator('.listing-error')).toContainText('Line 20:', { timeout: 30_000 });
  });
});
