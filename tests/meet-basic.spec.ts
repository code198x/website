import { test, expect, type Page } from '@playwright/test';

/** Meet BASIC: a course of BASIC stages in arcs, each checked by running the learner's program. */
const base = '/systems/sinclair-zx-spectrum/basic/meet-basic/';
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

test('the contents page lists twenty-two stages under four arcs, beside the finished postcard', async ({ page }) => {
  await page.goto(base);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  await expect(page.locator('.course-draft')).toHaveCount(0);
  await expect(page.locator('.course-arc h3')).toHaveText(['Hello, Spectrum', 'Postcard', 'Bust', 'Keep Moving']);
  await expect(page.locator('.course-contents li')).toHaveCount(22);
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
  await expect(page.locator('.course-tally')).toHaveText('1 of 22 stages passed');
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

test('Start again puts the starting program back, and can be undone', async ({ page }) => {
  await arrive(page, `${arc}stored-lines/`, '0 OK');
  const source = page.locator('textarea.sandbox-source');
  const original = await source.inputValue();
  await source.fill('10 PRINT "mine"');
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(source).toHaveValue(original);
  await page.getByRole('button', { name: 'Put my edits back' }).click();
  await expect(source).toHaveValue('10 PRINT "mine"');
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
  await expect(page.locator('.course-strip li')).toHaveCount(22);
});

test('the dice game passes once it can be heard, and then plays on the page with sound', async ({ page, isMobile }) => {
  // It waits for real Spectrum time, which a busy machine stretches.
  test.setTimeout(120_000);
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

test('a walker goes while a key is held, stops at the edge, and stands still once it is let go', async ({ page, isMobile }) => {
  // It waits for real Spectrum time, which a busy machine stretches.
  test.setTimeout(120_000);
  const walker = async () => ((await screen(page).textContent())!.split('\n')[15] ?? '').indexOf('A');
  await arrive(page, `${base}keep-moving/edges/`, 'A');
  const source = page.locator('textarea.sandbox-source');
  await check(page).click();
  await expect(result(page)).toContainText('Not yet: P was held, and the walker walked off the right', { timeout: 60_000 });
  await source.fill(`${await source.inputValue()}\n 110 IF n<0 THEN LET n=0\n 120 IF n>31 THEN LET n=31`);
  await check(page).click();
  await expect(result(page)).toContainText('Passed:', { timeout: 60_000 });
  await expect.poll(walker, { timeout: 30_000 }).toBe(4);
  const key = page.getByRole('button', { name: 'P', exact: true });
  // A phone has no keys to hold, so the page has one under the Spectrum.
  if (isMobile) {
    await key.scrollIntoViewIfNeeded();
    const box = (await key.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  } else await page.locator('.sandbox-screen').focus();
  const hold = () => (isMobile ? page.mouse.down() : page.keyboard.down('p'));
  const letGo = () => (isMobile ? page.mouse.up() : page.keyboard.up('p'));
  await hold();
  await expect.poll(walker, { timeout: 15_000 }).toBeGreaterThan(6);
  await letGo();
  await page.waitForTimeout(500);
  // It is rubbed out and drawn again all the time, so a look can fall between the two.
  let stood = -1;
  await expect.poll(async () => (stood = await walker())).toBeGreaterThan(-1);
  expect(stood).toBeLessThan(31);
  await page.waitForTimeout(1000);
  await expect.poll(walker).toBe(stood);
  await hold();
  await expect.poll(walker, { timeout: 15_000 }).toBe(31);
  await page.waitForTimeout(1000);
  await expect.poll(walker).toBe(31);
  await letGo();
});

test('the trail in the masthead stays on one line beside a long course', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone shows only the way back');
  await page.goto(`${base}keep-moving/walker/`);
  const trail = page.getByRole('navigation', { name: /breadcrumb/i });
  for (const width of [1440, 1100, 1024, 900]) {
    await page.setViewportSize({ width, height: 900 });
    const tops = await Promise.all(['ZX Spectrum', 'Meet BASIC'].map(async (name) => (await trail.getByRole('link', { name }).last().boundingBox())!.y));
    expect(tops[0], `at ${width} pixels`).toBeCloseTo(tops[1], 0);
  }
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

test('old lesson addresses go to the stages nearest them, and the numbered ones to the reference', async ({ page }) => {
  for (const [old, now] of [
    [`${base}unit-01-make-the-spectrum-answer/`, `${base}hello-spectrum/colours-everywhere/`],
    ['/sinclair-zx-spectrum/basic/meet-basic/unit-07-choose-a-new-secret', `${base}bust/rolling/`],
    [`${base}unit-14`, '/systems/sinclair-zx-spectrum/basic/basic-reference/unit-14'],
  ]) {
    await page.goto(old);
    await expect(page).toHaveURL(new RegExp(`${now.replace(/\/$/, '')}/?$`));
  }
});

test('ticks from the old lessons are kept, and the page says the course starts as new', async ({ page }) => {
  await page.goto('/progress/');
  await page.evaluate((lesson) => localStorage.setItem('code198x-progress', JSON.stringify({ [lesson]: true })), `${base}unit-01-make-the-spectrum-answer/`);
  await page.reload();
  await expect(page.locator('.progress-lessons li')).toContainText(['These lessons are now a course']);
  await expect(page.locator('.progress-course[data-course="basic/meet-basic"] .progress-tally')).toHaveText('Not started');
});

test('the guide the games link to has the typing and saving sections', async ({ page }) => {
  await page.goto('/systems/sinclair-zx-spectrum/getting-started/');
  for (const id of ['type-on-the-spectrum', 'keep-a-copy-outside-the-spectrum']) await expect(page.locator(`h2#${id}`)).toHaveCount(1);
});

test('Learn offers Meet BASIC as the way into Spectrum BASIC, and not as a short course', async ({ page }) => {
  await page.goto('/learn/');
  const way = page.locator('.games.openings a', { hasText: 'ZX Spectrum BASIC' });
  await expect(way).toContainText('Meet BASIC · 22 stages');
  await expect(way).toHaveAttribute('href', base);
  await expect(page.locator(`.games:not(.openings) a[href="${base}"]`)).toHaveCount(0);
});

test('the first-session page holds its own listing, and its outline leaves out the closed Spectrum', async ({ page }) => {
  await page.goto('/try/spectrum-basic/');
  await expect(page.getByRole('textbox', { name: 'Your BASIC listing' })).toHaveValue(/PRINT "Welcome"/);
  await expect(page.locator('.toc a[href="#run-an-editable-listing"]')).toHaveCount(1);
  await expect(page.locator('.toc a', { hasText: 'Your Spectrum' })).toHaveCount(0);
});

test('the first press of Run and check is answered when the checker is the last script to start', async ({ page }) => {
  await page.goto('/setup/');
  await page.route(/CourseStage\.astro\?astro&type=script/, async (route) => {
    await new Promise((go) => setTimeout(go, 4000));
    await route.continue();
  });
  await page.locator('.setup-content').getByRole('link', { name: 'Write your first Spectrum BASIC program' }).click();
  await check(page).click();
  await expect(result(page)).toContainText('Not yet:', { timeout: 20_000 });
});
