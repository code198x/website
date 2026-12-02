import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs/promises';

const preview = '/catalogue/course-stage/';
// The learner's own answer: not the "Show me" one, which wouldn't pass the stage.
const green = ' org 32768\nstart:\n ld a,%100\n out ($FE),a\nhold:\n jr hold\n end start\n';

async function write(page: Page, source: string) {
  await page.locator('.course-stage .sandbox-source').fill(source);
}

const result = (page: Page) => page.locator('.course-stage-result');
/** The visible screen's top-left border pixel, as a rough colour name. */
const borderPixel = (page: Page) => page.locator('.course-stage .sandbox-screen').evaluate((canvas: HTMLCanvasElement) => {
  const copy = document.createElement('canvas');
  copy.width = canvas.width; copy.height = canvas.height;
  const context = copy.getContext('2d')!;
  context.drawImage(canvas, 0, 0);
  const [r, g, b] = context.getImageData(4, 4, 1, 1).data;
  return r > 96 && g < 96 && b < 96 ? 'red' : `rgb(${r},${g},${b})`;
});
const progress = (page: Page) => page.locator('.course-stage-progress');

test('a wrong program fails with the check message and a right one passes', async ({ page }) => {
  await page.goto(preview);
  const check = page.getByRole('button', { name: 'Run and check' });
  await expect(check).toBeEnabled();
  await check.click();
  await expect(result(page)).toHaveAttribute('role', 'status');
  await expect(result(page)).toContainText('Not yet: The border is red, not green.', { timeout: 30_000 });
  await expect(progress(page)).toBeHidden();

  await write(page, green);
  await check.click();
  await expect(result(page)).toContainText('Passed: The border is green', { timeout: 30_000 });
  // The verdict says it passed; no second line repeats it.
  await expect(progress(page)).toBeHidden();

  await page.reload();
  await expect(progress(page)).toHaveText('You passed this stage on an earlier visit. That still counts, whatever you try now.');
  await expect(result(page)).not.toContainText('Not yet');

  // A wrong program now fails on its own terms; the earlier pass still stands beside it.
  // The stage shows the draft row only now, with a saved draft to restore or discard.
  await page.getByRole('button', { name: 'Discard saved draft' }).click();
  await write(page,' org 32768\nstart:\n ld a,2\n out ($FE),a\nhold:\n jr hold\n end start\n');
  await check.click();
  await expect(result(page)).toContainText('Not yet: The border is red', { timeout: 30_000 });
  await expect(progress(page)).toContainText('on an earlier visit');
});

test('run and check runs the visible machine too, and Ctrl+Enter does both', async ({ page, isMobile }) => {
  await page.goto(preview);
  // The stage trims the sandbox: its own controls and the empty draft row are hidden, and the editor is open.
  await expect(page.locator('.course-stage .sandbox-controls')).toBeHidden();
  await expect(page.locator('.course-stage .sandbox-draft')).toBeHidden();
  await expect(page.locator('.course-stage .sandbox-source')).toBeVisible();

  const visibleRun = page.locator('.course-stage .sandbox-status');
  await expect(page.locator('.course-stage .sandbox-run')).toBeEnabled({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(visibleRun).toHaveText(/Running/, { timeout: 30_000 });
  // The machine on screen really runs it: its border turns red once the tape has loaded.
  await expect.poll(() => borderPixel(page), { timeout: 30_000 }).toEqual('red');
  await expect(result(page)).toContainText('Not yet: The border is red', { timeout: 30_000 });

  test.skip(isMobile, 'a phone has no Ctrl+Enter');
  await write(page, green);
  await page.locator('.course-stage .sandbox-source').press('Control+Enter');
  await expect(result(page)).toContainText('Passed: The border is green', { timeout: 30_000 });
});

test('a program that does not assemble says what the assembler found', async ({ page }) => {
  await page.goto(preview);
  await write(page, ' org 32768\nstart:\n ld a,\n end start\n');
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(result(page)).toContainText("Not yet: Your program didn't assemble", { timeout: 30_000 });
});

test('show me fills the editor with a working answer, but checking it unchanged does not pass the stage', async ({ page }) => {
  await page.goto(preview);
  await page.getByRole('button', { name: 'Show me' }).click();
  const editor = page.locator('.course-stage .sandbox-source');
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue(/ld a,4/);
  await expect(page.locator('.course-stage-answer')).toContainText('Green is colour 4');
  await expect(progress(page)).toContainText('You looked at the answer');

  const check = page.getByRole('button', { name: 'Run and check' });
  await check.click();
  await expect(result(page)).toContainText(`That's the answer from "Show me", and it works`, { timeout: 30_000 });
  await expect(result(page)).not.toContainText('Passed:');
  await expect(progress(page)).toContainText('You looked at the answer');

  // Spacing and line endings don't make it the learner's own.
  await editor.fill((await editor.inputValue()).replace(/\n/g, '  \r\n'));
  await check.click();
  await expect(result(page)).toContainText(`That's the answer from "Show me"`, { timeout: 30_000 });

  // A real change does: here, the same colour written another way.
  await editor.fill((await editor.inputValue()).replace('ld a,4', 'ld a,%100'));
  await check.click();
  await expect(result(page)).toContainText('Passed:', { timeout: 30_000 });
  await expect(progress(page)).toBeHidden();
  // Passing stays passed: moving on afterwards doesn't undo it.
  await page.getByRole('button', { name: 'Skip this stage' }).click();
  await expect(progress(page)).toBeHidden();
  await page.reload();
  await expect(progress(page)).toContainText('You passed this stage on an earlier visit');
});

test('moving on records a skip that survives a reload', async ({ page }) => {
  await page.goto(preview);
  await page.getByRole('button', { name: 'Skip this stage' }).click();
  await expect(progress(page)).toHaveText('Skipped. You can come back to this stage at any time.');
  await page.reload();
  await expect(progress(page)).toContainText('You skipped this stage on an earlier visit');
});

test('progress saves to a file and loads into another browser', async ({ page, browser }, testInfo) => {
  await page.goto(preview);
  await write(page, green);
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 30_000 });

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save my progress' }).click()]);
  expect(download.suggestedFilename()).toBe('code198x-progress.json');
  const file = testInfo.outputPath('progress.json');
  await download.saveAs(file);
  expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({ version: 1, courses: { 'preview/course-stage': { border: 'passed' } } });

  const other = await browser.newPage();
  await other.goto(preview);
  await expect(other.locator('.course-stage-check')).toBeEnabled();
  await expect(progress(other)).toBeHidden();
  await other.locator('.course-progress-input').setInputFiles(file);
  await expect(other.locator('.course-progress-status')).toContainText('Loaded progress.json');
  await expect(progress(other)).toHaveText('You passed this stage on an earlier visit. That still counts, whatever you try now.');

  await other.locator('.course-progress-input').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2,"courses":{}}') });
  await expect(other.locator('.course-progress-status')).toHaveText('That progress file is version 2; this page reads version 1.');
  await other.close();
});

test('the stage works from the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard navigation is a desktop concern');
  await page.goto(preview);
  const check = page.locator('.course-stage-check');
  await expect(check).toBeEnabled();
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(result(page)).toContainText('Not yet', { timeout: 30_000 });
  await page.keyboard.press('Tab');
  await expect(page.locator('.course-stage-show')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.course-stage .sandbox-source')).toHaveValue(/ld a,4/);
  await page.keyboard.press('Shift+Tab');
  await expect(check).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(result(page)).toContainText('and it works', { timeout: 30_000 });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('.course-stage-move')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.course-progress-save')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.course-progress-input')).toBeFocused();
});
