import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs/promises';

const preview = '/catalogue/course-stage/';
// The learner's own answer: not the "Show me" one, which wouldn't pass the stage.
const green = ' org 32768\nstart:\n ld a,%100\n out ($FE),a\nhold:\n jr hold\n end start\n';

/** The assembly stage; the page also has a BASIC one. */
const border = (page: Page) => page.locator('.course-stage[data-stage="border"]');
const hello = (page: Page) => page.locator('.course-stage[data-stage="hello-name"]');
/** What the BASIC stage's visible Spectrum has on its screen, from its transcript. */
const screenText = (page: Page) => hello(page).locator('.basic-stage-transcript pre');
/** A learner's own greeting: not the "Show me" one. */
const greeting = '  10 INPUT "Name? ";n$\n  20 PRINT "Welcome, ";n$';

async function write(page: Page, source: string) {
  await border(page).locator('.sandbox-source').fill(source);
}

const result = (page: Page) => border(page).locator('.course-stage-result');
/** The visible screen's top-left border pixel, as a rough colour name. */
const borderPixel = (page: Page) => border(page).locator('.sandbox-screen').evaluate((canvas: HTMLCanvasElement) => {
  const copy = document.createElement('canvas');
  copy.width = canvas.width; copy.height = canvas.height;
  const context = copy.getContext('2d')!;
  context.drawImage(canvas, 0, 0);
  const [r, g, b] = context.getImageData(4, 4, 1, 1).data;
  return r > 96 && g < 96 && b < 96 ? 'red' : `rgb(${r},${g},${b})`;
});
const progress = (page: Page) => border(page).locator('.course-stage-progress');

test('a wrong program fails with the check message and a right one passes', async ({ page }) => {
  await page.goto(preview);
  const check = border(page).getByRole('button', { name: 'Run and check' });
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
  // The passing program is back without being asked for, and nothing offers to restore or discard it.
  await expect(border(page).locator('.sandbox-source')).toHaveValue(green);
  await expect(border(page).locator('.sandbox-draft')).toBeHidden();
  await write(page,' org 32768\nstart:\n ld a,2\n out ($FE),a\nhold:\n jr hold\n end start\n');
  await check.click();
  await expect(result(page)).toContainText('Not yet: The border is red', { timeout: 30_000 });
  await expect(progress(page)).toContainText('on an earlier visit');
});

test('run and check runs the visible machine too, and Ctrl+Enter does both', async ({ page, isMobile }) => {
  await page.goto(preview);
  // The stage trims the sandbox: its own controls and the empty draft row are hidden, and the editor is open.
  await expect(border(page).locator('.sandbox-controls')).toBeHidden();
  await expect(border(page).locator('.sandbox-draft')).toBeHidden();
  await expect(border(page).locator('.sandbox-source')).toBeVisible();

  const visibleRun = border(page).locator('.sandbox-status');
  await expect(border(page).locator('.sandbox-run')).toBeEnabled({ timeout: 30_000 });
  await border(page).getByRole('button', { name: 'Run and check' }).click();
  await expect(visibleRun).toHaveText(/Running/, { timeout: 30_000 });
  // The machine on screen really runs it: its border turns red once the tape has loaded.
  await expect.poll(() => borderPixel(page), { timeout: 30_000 }).toEqual('red');
  await expect(result(page)).toContainText('Not yet: The border is red', { timeout: 30_000 });

  test.skip(isMobile, 'a phone has no Ctrl+Enter');
  await write(page, green);
  await border(page).locator('.sandbox-source').press('Control+Enter');
  await expect(result(page)).toContainText('Passed: The border is green', { timeout: 30_000 });
});

test('a program that does not assemble says what the assembler found', async ({ page }) => {
  await page.goto(preview);
  await write(page, ' org 32768\nstart:\n ld a,\n end start\n');
  await border(page).getByRole('button', { name: 'Run and check' }).click();
  await expect(result(page)).toContainText("Not yet: Your program didn't assemble", { timeout: 30_000 });
});

test('a learner who arrives at the model answer without seeing it passes', async ({ page }) => {
  await page.goto(preview);
  const answer = await border(page).locator('.course-stage-reference').evaluate((template: HTMLTemplateElement) => template.content.textContent ?? '');
  expect(answer).toContain('ld a,4');
  await write(page, answer);
  await border(page).getByRole('button', { name: 'Run and check' }).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 30_000 });
  await expect(result(page)).not.toContainText('Show me');
});

test('show me fills the editor with a working answer, but checking it unchanged does not pass the stage', async ({ page }) => {
  await page.goto(preview);
  await border(page).getByRole('button', { name: 'Show me' }).click();
  const editor = border(page).locator('.sandbox-source');
  await expect(editor).toBeVisible();
  await expect(editor).toHaveValue(/ld a,4/);
  await expect(border(page).locator('.course-stage-answer')).toContainText('Green is colour 4');
  await expect(progress(page)).toContainText('You looked at the answer');

  const check = border(page).getByRole('button', { name: 'Run and check' });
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
  // Passing stays passed, and a passed stage with nowhere to go on to offers nothing to skip.
  await expect(border(page).getByRole('button', { name: /Skip this stage|Next stage/ })).toBeHidden();
  await page.reload();
  await expect(progress(page)).toContainText('You passed this stage on an earlier visit');
});

test('moving on records a skip that survives a reload', async ({ page }) => {
  await page.goto(preview);
  await border(page).getByRole('button', { name: 'Skip this stage' }).click();
  await expect(progress(page)).toHaveText('Skipped. You can come back to this stage at any time.');
  await page.reload();
  await expect(progress(page)).toContainText('You skipped this stage on an earlier visit');
});

test('progress saves to a file and loads into another browser', async ({ page, browser }, testInfo) => {
  await page.goto(preview);
  await write(page, green);
  await border(page).getByRole('button', { name: 'Run and check' }).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 30_000 });

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save my progress' }).click()]);
  expect(download.suggestedFilename()).toBe('code198x-progress.json');
  const file = testInfo.outputPath('progress.json');
  await download.saveAs(file);
  expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({ version: 1, courses: { 'preview/course-stage': { border: 'passed' } } });

  const other = await browser.newPage();
  await other.goto(preview);
  await expect(border(other).locator('.course-stage-check')).toBeEnabled();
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
  const check = border(page).locator('.course-stage-check');
  await expect(check).toBeEnabled();
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(result(page)).toContainText('Not yet', { timeout: 30_000 });
  await page.keyboard.press('Tab');
  await expect(border(page).locator('.course-stage-show')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(border(page).locator('.sandbox-source')).toHaveValue(/ld a,4/);
  await page.keyboard.press('Shift+Tab');
  await expect(check).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(result(page)).toContainText('and it works', { timeout: 30_000 });
  // Past "Show me" and "Start again", which the shown answer has brought out.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(border(page).locator('.course-stage-again')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(border(page).locator('.course-stage-move')).toBeFocused();
  // Then the next stage, from its screen.
  await page.keyboard.press('Tab');
  await expect(hello(page).locator('.sandbox-screen')).toBeFocused();
});

test.describe('a BASIC stage', () => {
  const verdict = (page: Page) => hello(page).locator('.course-stage-result');

  test('fails the starting listing on the hidden machine, runs it on the visible one, and passes an answer', async ({ page, isMobile }) => {
    await page.goto(preview);
    const check = hello(page).getByRole('button', { name: 'Run and check' });
    await expect(check).toBeEnabled();
    await check.click();
    await expect(verdict(page)).toContainText("Not yet: Your program was given the name Grace but didn't print it.", { timeout: 30_000 });
    await expect(hello(page).locator('.basic-stage-status')).toContainText('Running your listing', { timeout: 30_000 });
    // The visible Spectrum loaded the tape and ran it: it is asking.
    await expect(screenText(page)).toContainText('What is your name?', { timeout: 30_000 });

    await hello(page).locator('.sandbox-source').fill(greeting);
    await check.click();
    await expect(verdict(page)).toContainText('Passed: Your program printed the name it was given, Grace.', { timeout: 30_000 });

    test.skip(isMobile, 'a phone has no Ctrl+Enter');
    await hello(page).locator('.sandbox-source').fill('  10 INPUT "Name? ";n$\n  20 PRINT "Hi"');
    await hello(page).locator('.sandbox-source').press('Control+Enter');
    await expect(verdict(page)).toContainText("Not yet: Your program was given the name Grace but didn't print it.", { timeout: 30_000 });
  });

  test('a listing the Spectrum will not take says why, beside the listing and in the verdict', async ({ page }) => {
    await page.goto(preview);
    const listing = hello(page).locator('.sandbox-source');
    await listing.fill('  10 PRINT "unclosed');
    await hello(page).getByRole('button', { name: 'Run and check' }).click();
    await expect(verdict(page)).toContainText("Not yet: The Spectrum wouldn't take your listing", { timeout: 30_000 });
    await expect(hello(page).locator('.listing-error')).toContainText('quotation mark');
    await expect(listing).toHaveAttribute('aria-invalid', 'true');
  });

  test('show me puts a working listing in, and checking it unchanged does not pass', async ({ page }) => {
    await page.goto(preview);
    await hello(page).getByRole('button', { name: 'Show me' }).click();
    await expect(hello(page).locator('.sandbox-source')).toHaveValue(/PRINT "Hello, ";n\$/);
    await expect(hello(page).locator('.course-stage-answer')).toContainText('INPUT puts what you type');
    await hello(page).getByRole('button', { name: 'Run and check' }).click();
    await expect(verdict(page)).toContainText(`That's the answer from "Show me", and it works`, { timeout: 30_000 });
  });

  test('typing on the screen answers the visible Spectrum\'s INPUT', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no physical keyboard; the next test covers its typing line');
    await page.goto(preview);
    await hello(page).locator('.sandbox-source').fill(greeting);
    await hello(page).getByRole('button', { name: 'Run and check' }).click();
    await expect(screenText(page)).toContainText('Name?', { timeout: 30_000 });
    await hello(page).locator('.sandbox-screen').click();
    // The ROM reads the keyboard once a frame, so each key is held for a few.
    const tap = async (key: string) => {
      await page.keyboard.down(key);
      await page.waitForTimeout(100);
      await page.keyboard.up(key);
      await page.waitForTimeout(100);
    };
    await page.keyboard.down('Shift');
    await tap('KeyA');
    await page.keyboard.up('Shift');
    for (const key of ['KeyD', 'KeyA', 'Enter']) await tap(key);
    await expect(screenText(page)).toContainText('Welcome, Ada', { timeout: 10_000 });
  });

  test('works from the keyboard alone, and running keeps focus on the button', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard navigation is a desktop concern');
    await page.goto(preview);
    const check = hello(page).locator('.course-stage-check');
    await expect(check).toBeEnabled();
    await hello(page).locator('.sandbox-screen').focus();
    // Screen, its two drawers, the listing and its options, then the stage's buttons.
    for (const target of ['summary >> text=Typing on a phone or tablet', 'summary >> text=Screen text', '.sandbox-source', 'summary >> text=Listing options', '.course-stage-check']) {
      await page.keyboard.press('Tab');
      await expect(hello(page).locator(target)).toBeFocused();
    }
    await page.keyboard.press('Enter');
    await expect(verdict(page)).toContainText('Not yet', { timeout: 30_000 });
    await expect(hello(page).locator('.basic-stage-status')).toContainText('Running your listing');
    await expect(check).toBeFocused();
  });

  test('the typing line answers INPUT without a keyboard', async ({ page }) => {
    await page.goto(preview);
    await hello(page).locator('.sandbox-source').fill(greeting);
    await hello(page).getByRole('button', { name: 'Run and check' }).click();
    await expect(screenText(page)).toContainText('Name?', { timeout: 30_000 });
    await hello(page).getByText('Typing on a phone or tablet').click();
    await hello(page).getByLabel('Type a line, sent with Enter').fill('Ada Lovelace, 1815!');
    await hello(page).getByRole('button', { name: 'Send' }).click();
    await expect(screenText(page)).toContainText('Welcome, Ada Lovelace, 1815!', { timeout: 15_000 });
  });
});

test('a stage keeps edits without asking, and Start again can be undone', async ({ page }) => {
  await page.goto(preview);
  const source = border(page).locator('.sandbox-source');
  const again = border(page).locator('.course-stage-again');
  await expect(border(page).locator('.course-stage-check')).toBeEnabled();
  const start = await source.inputValue();
  await expect(again).toBeHidden();

  await source.fill(green);
  await expect(again).toHaveText('Start again');
  await page.reload();
  await expect(source).toHaveValue(green);
  await expect(border(page).locator('.sandbox-draft')).toBeHidden();

  await again.click();
  await expect(source).toHaveValue(start);
  await expect(again).toHaveText('Put my edits back');
  await again.click();
  await expect(source).toHaveValue(green);
  await expect(again).toHaveText('Start again');

  // Started again and left alone, nothing is kept.
  await again.click();
  await page.reload();
  await expect(border(page).locator('.course-stage-check')).toBeEnabled();
  await expect(source).toHaveValue(start);
  await expect(again).toBeHidden();
});

test('a draft from an older starting program is dropped with a note', async ({ page }) => {
  await page.goto(preview);
  await expect(border(page).locator('.course-stage-check')).toBeEnabled();
  const start = await border(page).locator('.sandbox-source').inputValue();
  await border(page).locator('.sandbox-source').fill(green);
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.startsWith('code198x:assembly-draft:') && name.includes('border'))!;
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), revision: 'an older one' }));
  });
  await page.reload();
  await expect(border(page).locator('.sandbox-source')).toHaveValue(start);
  await expect(border(page).locator('.sandbox-draft-status')).toHaveText('This stage’s starting program has changed since your last visit, so it opens fresh.');
  await expect(border(page).getByRole('button', { name: /draft/i })).toHaveCount(0);
});
