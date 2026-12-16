import { test, expect, type Page } from '@playwright/test';

/**
 * Meet BASIC as a course, while it is being built: BASIC stages in arcs. Its
 * pages exist only on the development server.
 */
const base = '/catalogue/course/meet-basic/';
const arc = `${base}hello-spectrum/`;
const screen = (page: Page) => page.locator('.basic-stage-transcript pre');
const result = (page: Page) => page.locator('.course-stage-result');
const check = (page: Page) => page.getByRole('button', { name: 'Run and check' });
/** Opens a stage and waits for its starting program to have run on the visible Spectrum. */
async function arrive(page: Page, address: string, printed: string) {
  await page.goto(address);
  await page.locator('.sandbox-screen').scrollIntoViewIfNeeded();
  await expect(screen(page)).toContainText(printed, { timeout: 30_000 });
}

test('the contents page lists seventeen stages under three arcs, beside the finished postcard', async ({ page }) => {
  await page.goto(base);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('.course-arc h3')).toHaveText(['Hello, Spectrum', 'Postcard', 'Bust']);
  await expect(page.locator('.course-contents li')).toHaveCount(17);
  expect(await page.locator('.course-finish-screen').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(352);
  await expect(page.locator('.course-continue')).toHaveAttribute('href', /\/hello-spectrum\/colours-everywhere\/$/);
});

test('a stage runs its program on arrival, says what is wrong when asked, and passes once mended', async ({ page }) => {
  await arrive(page, `${arc}colours-everywhere/`, '0 OK');
  await expect(result(page)).toBeHidden();
  await check(page).click();
  await expect(result(page)).toContainText('Not yet: The border is red, not blue', { timeout: 30_000 });
  await page.locator('textarea.sandbox-source').fill('10 PAPER 6\n20 CLS\n30 BORDER 1');
  await check(page).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 30_000 });
  await page.goto(base);
  await expect(page.locator('.course-tally')).toHaveText('1 of 17 stages passed');
  await expect(page.locator('.course-continue')).toHaveAttribute('href', /\/hello-spectrum\/stored-lines\/$/);
});

test("the learner's Spectrum shows only what their program printed, from the top row", async ({ page }) => {
  await arrive(page, `${arc}title-card/`, 'Ada Lovelace');
  // A tape would leave "Program: title-card" here, over the title.
  expect((await screen(page).textContent())!.split('\n')[0]).toBe('Ada Lovelace');
});

test('K lists the program on the Spectrum, as the lesson says', async ({ page, isMobile }) => {
  await arrive(page, `${arc}stored-lines/`, '0 OK');
  if (isMobile) {
    await page.locator('.basic-stage-input summary').click();
    await page.locator('.basic-stage-line input').fill('k');
    await page.getByRole('button', { name: 'Send' }).click();
  } else {
    await page.locator('.sandbox-screen').click();
    await page.keyboard.press('k', { delay: 100 });
    await page.waitForTimeout(300);
    await page.keyboard.press('Enter', { delay: 100 });
  }
  await expect(screen(page)).toContainText('10 PRINT "The sea', { timeout: 15_000 });
});

test('a title card is saved, survives the Spectrum being switched off, and can be kept as a tape', async ({ page }) => {
  test.setTimeout(150_000);
  await arrive(page, `${arc}keep-it/`, 'Ada Lovelace');
  const status = page.locator('.basic-stage-status');
  await expect(status).toContainText('Your lines are typed', { timeout: 30_000 });
  await check(page).click();
  await expect(result(page)).toContainText('Not yet: Nothing has been saved yet', { timeout: 60_000 });
  await page.locator('textarea.sandbox-source').fill('SAVE "card"\nLOAD ""\nRUN');
  await check(page).click();
  await page.locator('.sandbox-screen').scrollIntoViewIfNeeded();
  await expect(status).toContainText('Saving to the tape', { timeout: 30_000 });
  await expect(status).toContainText('Switched off', { timeout: 30_000 });
  await expect(status).toContainText('Your lines are typed', { timeout: 60_000 });
  expect((await screen(page).textContent())!.split('\n')[0]).toContain('Ada Lovelace');
  await expect(screen(page)).toContainText('0 OK, 10:1');
  await expect(result(page)).toContainText('Passed:', { timeout: 60_000 });
  const tape = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download your tape' }).click();
  expect((await tape).suggestedFilename()).toBe('keep-it.tap');
});

test('a finished postcard can be kept as a tape', async ({ page }) => {
  await arrive(page, `${base}postcard/whole-postcard/`, '<=>');
  await page.locator('.listing-options summary').click();
  const tape = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download tape' }).click();
  expect((await tape).suggestedFilename()).toBe('whole-postcard.tap');
});

test('a boat in the listing is drawn as the three characters the learner types', async ({ page }) => {
  await page.goto(`${base}postcard/print-at/`);
  for (const part of ['textarea', 'pre']) {
    await expect(page.locator(`.listing-editor > ${part}`)).toHaveCSS('font-variant-ligatures', 'none');
  }
});

test('the postcard is passed at night, with its window lit and a greeting', async ({ page }) => {
  await arrive(page, `${base}postcard/whole-postcard/`, '<=>');
  await check(page).click();
  await expect(result(page)).toContainText("Not yet: It's still day", { timeout: 30_000 });
  const source = page.locator('textarea.sandbox-source');
  // Giving the window's line a bigger number is enough to move it, wherever it stays in the editor.
  await source.fill((await source.inputValue())
    .replace('BORDER 7: PAPER 7: INK 0', 'BORDER 0: PAPER 1: INK 7')
    .replace(/^ *100 /m, ' 140 ') + '\n 150 PRINT AT 20,2;"WISH YOU WERE HERE"');
  await check(page).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 30_000 });
});

test('a lesson lists only its own part of the course beside it', async ({ page }) => {
  await page.goto(`${base}bust/names/`);
  await expect(page.locator('.course-rail-title')).toHaveText('Meet BASIC: Bust');
  await expect(page.locator('.course-rail li')).toHaveCount(7);
  await expect(page.locator('.course-rail li[aria-current]')).toContainText('11');
  await expect(page.locator('.course-strip li')).toHaveCount(17);
});

test('the dice game passes once it can be heard, and then plays on the page with sound', async ({ page, isMobile }) => {
  // Every key clicks, for a frame at most. Only a note makes several noisy frames in a row.
  await page.addInitScript(() => {
    let noisy = 0;
    const post = MessagePort.prototype.postMessage as (...args: unknown[]) => void;
    MessagePort.prototype.postMessage = function (this: MessagePort, ...args: unknown[]) {
      if (args[0] instanceof Float32Array) noisy = Math.max(...args[0]) - Math.min(...args[0]) > 0.1 ? noisy + 1 : 0;
      if (noisy === 4) document.documentElement.dataset.heard = '';
      post.apply(this, args);
    } as typeof MessagePort.prototype.postMessage;
  });
  await arrive(page, `${base}bust/rattle/`, 'First player?');
  await check(page).click();
  await expect(result(page)).toContainText('Not yet: The game still plays, but without a sound', { timeout: 60_000 });
  await page.getByLabel('Sound', { exact: true }).check();
  const source = page.locator('textarea.sandbox-source');
  await source.fill((await source.inputValue()).replace('LET t=0\n 140', 'LET t=0: BEEP .5,-12\n 140') + '\n 112 FOR n=1 TO 5: BEEP .02,n*4: NEXT n');
  await check(page).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 60_000 });
  await expect(screen(page)).toContainText('First player?', { timeout: 30_000 });
  const line = async (text: string) => {
    if (!isMobile) {
      await page.locator('.sandbox-screen').click();
      for (const key of text) { await page.keyboard.press(key, { delay: 100 }); await page.waitForTimeout(150); }
      return page.keyboard.press('Enter', { delay: 100 });
    }
    if (!await page.locator('.basic-stage-line input').isVisible()) await page.locator('.basic-stage-input summary').click();
    await page.locator('.basic-stage-line input').fill(text);
    await page.getByRole('button', { name: 'Send' }).click();
  };
  await line('kim');
  await expect(screen(page)).toContainText('Second player?', { timeout: 15_000 });
  await expect(page.locator('html')).not.toHaveAttribute('data-heard');
  await line('lee');
  await expect(screen(page)).toContainText(/Roll \d/, { timeout: 15_000 });
  await expect(page.locator('html')).toHaveAttribute('data-heard', '', { timeout: 10_000 });
});

test('no stage is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(base);
  const stages = await page.locator('.course-contents a').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).pathname));
  for (const address of stages) {
    await page.goto(address);
    await expect(page.locator('.course-stage')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), address).toBeLessThanOrEqual(320);
  }
});
