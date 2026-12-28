import { test, expect } from '@playwright/test';

/** The prototype course page: contents, a stage, and progress carried between them. */
const base = '/systems/sinclair-zx-spectrum/assembly/pixel-sprites/';

test('the course page lists its stages, and a passed stage shows there', async ({ page }) => {
  await page.goto(base);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A sprite at any pixel');
  await expect(page.locator('.course-contents li')).toHaveCount(6);
  await page.screenshot({ path: 'test-results/course-page-contents.png', fullPage: true });

  await page.goto(`${base}eight-positions/`);
  const question = page.locator('.course-question');
  await expect(question).toHaveAttribute('data-ready', '');
  await question.getByLabel('00000111 11101000').check();
  await question.getByRole('button', { name: 'Check my answer' }).click();
  await expect(page.locator('.course-rail li[data-stage="eight-positions"]')).toHaveAttribute('data-state', 'passed');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/course-page-question-stage.png', fullPage: true });

  await page.goto(base);
  await expect(page.locator('.course-contents li[data-stage="eight-positions"]')).toHaveAttribute('data-state', 'passed');
  await expect(page.locator('.course-tally')).toHaveText('1 of 6 stages passed');
  await expect(page.locator('.course-continue')).toHaveText('Carry on');
});

test('a coded stage opens with its prediction and holds its machine', async ({ page }) => {
  await page.goto(`${base}flip-to-move/`);
  await expect(page.locator('.course-question[data-opening]')).toBeVisible();
  await expect(page.locator('.course-stage')).toBeVisible();
  await page.screenshot({ path: 'test-results/course-page-coded-stage.png', fullPage: true });
});

test('the sprite stage runs on arrival and shows its three ships', async ({ page }) => {
  await page.goto(`${base}draw-the-ship/`);
  await expect(page.locator('.course-stage')).toBeVisible();
  await page.waitForTimeout(4000);
  await page.locator('.course-stage').screenshot({ path: 'test-results/course-page-three-ships.png' });
  await page.goto(`${base}carry-a-pixel/`);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'test-results/course-page-stage-1.png', fullPage: true });
  // Arriving runs the program for show; it must not tell the learner they have failed.
  await expect(page.locator('.course-stage-result')).toBeHidden();
  await page.goto(`${base}draw-the-ship/`);
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('The ship meant for column 77 is at column 72');
});

test('the address stage starts with a line that stops short, and one added line fixes it', async ({ page }) => {
  await page.goto(`${base}screen-address/`);
  await expect(page.locator('.course-stage')).toBeVisible();
  await page.waitForTimeout(4000);
  await expect(page.locator('.course-stage-result')).toBeHidden();
  await page.screenshot({ path: 'test-results/course-page-screen-address.png', fullPage: true });
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('Rows 64 to 191 of the line are not where they belong');
  // The editor numbers its lines. It does not point at the line to change until a hint is asked for.
  await expect(page.locator('.course-editor-gutter').first()).toContainText('29');
  await expect(page.locator('.course-editor-mark').first()).toBeHidden();
  await expect(page.locator('.course-stage-before')).toBeHidden();
  const source = page.locator('.course-stage .sandbox-source');
  await source.fill((await source.inputValue()).replace(' rrca\n rrca  ', ' rrca\n rrca\n rrca  '));
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toHaveAttribute('data-outcome', 'passed');
  // Passed: the way on leads, in the controls and in the pager.
  await expect(page.locator('.course-stage-move')).toHaveText('Next stage');
  await expect(page.locator('.course-stage-move')).toHaveClass(/course-lead/);
  // It fades to the lead's dark fill, with light text on it.
  await expect.poll(() => page.locator('.course-stage-move').evaluate((button) => getComputedStyle(button).backgroundColor)).toBe('rgb(22, 22, 22)');
  await expect(page.locator('.course-page')).toHaveAttribute('data-here', 'passed');
  // The broken picture is kept, to set beside the fixed one.
  await expect(page.locator('.course-stage-before')).toBeVisible();
  await page.screenshot({ path: 'test-results/course-page-passed.png', fullPage: true });
});

test('hints are a ladder: the marked line, the written hints, then the answer', async ({ page }) => {
  await page.goto(`${base}carry-a-pixel/`);
  await expect(page.locator('.course-stage-check')).toBeEnabled();
  const stage = page.locator('.course-stage');
  const panel = stage.locator('.course-stage-hints');
  const mark = page.locator('.course-editor-mark').first();
  // "Show me" is the last rung of the hints, not a button offered from the start.
  const answer = page.getByRole('button', { name: 'Show me' });
  await expect(answer).toBeHidden();
  await expect(panel).toBeHidden();
  await expect(mark).toBeHidden();
  await expect(page.locator('.course-hints')).toHaveCount(0);

  await stage.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(mark).toBeVisible();
  await expect(panel).toContainText('Hint 1 of 4');
  await expect(panel.locator('li')).toHaveText(['The place to change is marked in your program.']);

  const more = stage.getByRole('button', { name: 'Another hint' });
  await more.click();
  await more.click();
  await expect(panel.locator('li')).toHaveCount(3);
  await expect(answer).toBeHidden();
  await more.click();
  await expect(panel).toContainText('Hint 4 of 4. That is every hint');
  await expect(panel.locator('li').last()).toContainText('You want three');
  await expect(more).toBeHidden();
  await expect(answer).toBeFocused();

  // Taking every hint does not stop a pass.
  const source = page.locator('.course-stage .sandbox-source');
  await source.fill((await source.inputValue()).replace('ld b,1', 'ld b,3'));
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toHaveAttribute('data-outcome', 'passed');
});

test('the mark follows its line into view from another tab, and a question keeps its hint box', async ({ page }) => {
  await page.goto(`${base}draw-the-ship/`);
  await expect(page.locator('.course-stage-check')).toBeEnabled();
  await page.getByRole('tab', { name: 'plot.inc' }).click();
  await page.locator('.course-stage').getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'Your program' })).toBeVisible();
  await expect(page.locator('.course-editor-mark').first()).toBeInViewport();
  expect(await page.locator('.course-stage .sandbox-source').evaluate((source: HTMLTextAreaElement) => source.scrollTop)).toBeGreaterThan(0);

  await page.goto(`${base}eight-positions/`);
  await page.locator('.course-hints summary').click();
  await expect(page.locator('.course-hints li:visible')).toHaveCount(1);
});

test('the last stage opens small, smears until fixed, and passes with four added lines', async ({ page }) => {
  await page.goto(`${base}flip-to-move/`);
  const source = page.locator('.course-stage .sandbox-source');
  const start = await source.inputValue();
  expect(start.split('\n').length).toBeLessThan(70);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/course-page-flip.png', fullPage: true });
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('trail');
  await source.fill(start.replace(
    ' ; Flip the ship off here, at its old place, before steer moves it.\n',
    ' ld a,(ship_x)\n ld e,a\n ld d,SHIP_ROW\n call draw_ship\n',
  ));
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toHaveAttribute('data-outcome', 'passed');
});

test('the address stage has the sum practised by hand, with a reason for each expected slip', async ({ page }) => {
  await page.goto(`${base}screen-address/`);
  const first = page.locator('.course-typed-question').first();
  await expect(first).toHaveAttribute('data-ready', '');
  await first.locator('input').fill('3');
  await first.getByRole('button', { name: 'Check' }).click();
  await expect(first.locator('.course-typed-result:visible')).toContainText('adds 256, not 1');
  await first.locator('input').fill('lots');
  await first.locator('input').press('Enter');
  await expect(first.locator('.course-typed-result:visible')).toContainText('not a number');
  await first.locator('input').fill('768');
  await first.locator('input').press('Enter');
  await expect(first.locator('.course-typed-result:visible')).toContainText('Yes.');
  const last = page.locator('.course-typed-question').nth(2);
  await last.locator('input').fill('3586');
  await last.locator('input').press('Enter');
  await expect(last.locator('.course-typed-result:visible')).toHaveAttribute('data-outcome', 'passed');
  expect(await page.evaluate(() => localStorage.getItem('code198x-courses') ?? '')).not.toContain('screen-address');
});

test('one page shows progress through the course, and starts it again when asked twice', async ({ page }) => {
  await page.goto(`${base}eight-positions/`);
  const question = page.locator('.course-question');
  await expect(question).toHaveAttribute('data-ready', '');
  await question.getByLabel('00000111 11101000').check();
  await question.getByRole('button', { name: 'Check my answer' }).click();
  await expect(page.locator('.course-rail li[data-stage="eight-positions"]')).toHaveAttribute('data-state', 'passed');

  await page.getByRole('link', { name: 'Your progress' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your progress');
  const board = page.locator('.progress-course[data-course="assembly/pixel-sprites"]');
  await expect(board.locator('.progress-tally')).toHaveText('1 of 6 stages passed');
  await expect(board.locator('li[data-stage="eight-positions"] .progress-state')).toHaveText('Passed');
  await expect(board.locator('li[data-stage="carry-a-pixel"] .progress-state')).toHaveText('Not started');
  await expect(board.getByRole('link', { name: 'Carry on' })).toHaveAttribute('href', /carry-a-pixel/);
  await page.screenshot({ path: 'test-results/course-page-progress.png', fullPage: true });

  await board.getByRole('button', { name: 'Start this course again' }).click();
  await board.getByRole('button', { name: 'Keep my progress' }).click();
  await expect(board.locator('.progress-tally')).toHaveText('1 of 6 stages passed');
  await board.getByRole('button', { name: 'Start this course again' }).click();
  await page.evaluate(() => localStorage.setItem('code198x:assembly-draft:v1:/somewhere:courses/sinclair-zx-spectrum/pixel-sprites/carry-a-pixel/start.asm', '{}'));
  await board.getByRole('button', { name: 'Yes, forget it' }).click();
  await expect(board.locator('.progress-tally')).toHaveText('Not started');
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('code198x:assembly-draft:')))).toEqual([]);
  await expect(board.getByRole('button', { name: 'Start this course again' })).toBeHidden();
  await page.goto(base);
  await expect(page.locator('.course-contents li[data-stage="eight-positions"]')).toHaveAttribute('data-state', '');
  await expect(page.getByRole('link', { name: 'See your progress' })).toBeHidden();
});

test('forgetting everything asks first, then clears courses, lessons and drafts', async ({ page }) => {
  await page.goto('/progress/');
  await page.evaluate(() => {
    localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/pixel-sprites': { 'carry-a-pixel': 'passed' } } }));
    localStorage.setItem('code198x-progress', JSON.stringify({ '/systems/sinclair-zx-spectrum/assembly/meteor-storm/unit-01/': true, '/systems/sinclair-zx-spectrum/assembly/meteor-storm/unit-02/': true }));
    localStorage.setItem('code198x:assembly-draft:v1:/somewhere:courses/sinclair-zx-spectrum/pixel-sprites/carry-a-pixel/start.asm', '{}');
  });
  await page.reload();
  await expect(page.locator('.progress-course[data-course="assembly/pixel-sprites"] .progress-tally')).toHaveText('1 of 6 stages passed');
  await expect(page.locator('.progress-lessons li')).toContainText(['Meteor storm']);
  await expect(page.locator('.progress-lessons li')).toContainText(['2 lessons done']);
  await page.screenshot({ path: 'test-results/course-page-progress-full.png', fullPage: true });

  await page.getByRole('button', { name: 'Forget everything', exact: true }).click();
  await page.getByRole('button', { name: 'Keep my progress' }).last().click();
  await expect(page.locator('.progress-course[data-course="assembly/pixel-sprites"] .progress-tally')).toHaveText('1 of 6 stages passed');
  await page.getByRole('button', { name: 'Forget everything', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, forget everything' }).click();
  await expect(page.locator('.progress-all-done')).toContainText('Everything is forgotten');
  await expect(page.locator('.progress-course[data-course="assembly/pixel-sprites"] .progress-tally')).toHaveText('Not started');
  await expect(page.locator('.progress-lessons')).toBeHidden();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('code198x:assembly-draft:') || key === 'code198x-progress'))).toEqual([]);
});

test('the editor keeps its colours after moving from one stage to the next', async ({ page }) => {
  await page.goto(`${base}carry-a-pixel/`);
  const overlaid = () => page.locator('.course-stage .assembly-editor .sandbox-source').evaluate((source) => getComputedStyle(source).color);
  await expect.poll(overlaid).toBe('rgba(0, 0, 0, 0)');
  // The site's router swaps the page in place; the editor's styles must come with it.
  await page.locator('.course-rail a[href$="screen-address/"]').click();
  await page.waitForURL('**/screen-address/');
  await expect.poll(overlaid).toBe('rgba(0, 0, 0, 0)');
  const box = await page.locator('.course-stage .sandbox-source').boundingBox();
  expect(box!.width).toBeLessThan(700);
});

test('figures draw bytes as pixels, and a choice keeps its digits as its name', async ({ page }) => {
  await page.goto(`${base}carry-a-pixel/`);
  await expect(page.locator('.course-bits .bit[data-lit]')).toHaveCount(14);
  await expect(page.locator('.course-bits .bit[data-marked]')).toHaveCount(2);
  await page.goto(`${base}eight-positions/`);
  await expect(page.locator('.course-question-version:not([hidden]) .course-question-bits')).toHaveCount(4);
  await expect(page.getByLabel('00000111 11101000')).toBeVisible();
  await page.goto(`${base}screen-address/`);
  await expect(page.getByRole('img', { name: /Row 100, column 60 is in the second third/ })).toBeVisible();
  await expect(page.locator('.screen-map .map-total .map-add')).toHaveText('3207');
});

test('the contents show each stage\u2019s picture, and the last stage marks the end once all are passed', async ({ page }) => {
  await page.goto(base);
  const shots = page.locator('.course-contents-shot');
  await expect(shots).toHaveCount(6);
  for (const shot of await shots.all()) {
    await shot.scrollIntoViewIfNeeded();
    await expect.poll(() => shot.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(256);
  }

  await page.goto(`${base}flip-to-move/`);
  await expect(page.locator('.course-done')).toBeHidden();
  await page.evaluate(() => localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/pixel-sprites': Object.fromEntries(['carry-a-pixel', 'eight-positions', 'screen-address', 'find-a-pixel', 'draw-the-ship', 'flip-to-move'].map((stage) => [stage, 'passed'])) } })));
  await page.reload();
  await expect(page.locator('.course-done')).toBeVisible();
  await expect(page.locator('.course-done')).toContainText('You passed all 6 stages');
  await page.screenshot({ path: 'test-results/course-page-done.png', fullPage: true });
});

test('the program and its files are tabs on one editor', async ({ page, isMobile }) => {
  await page.goto(`${base}screen-address/`);
  await expect(page.locator('.course-stage-check')).toBeEnabled();
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveText(['Your program', 'plot.inc', 'helpers.inc']);
  await expect(page.locator('.sandbox-companions')).toBeHidden();
  await expect(page.getByRole('tabpanel', { name: 'Your program' })).toBeVisible();

  await tabs.nth(1).click();
  await expect(page.getByRole('tabpanel', { name: 'plot.inc' }).locator('textarea')).toHaveValue(/plot:/);
  await expect(page.getByRole('tabpanel', { name: 'Your program' })).toBeHidden();
  // A file reads like the program: coloured, with numbered lines.
  await expect(page.getByRole('tabpanel', { name: 'plot.inc' }).locator('.course-editor-gutter')).toContainText('2');
  if (!isMobile) {
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(2)).toBeFocused();
    await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(page.getByRole('tabpanel', { name: 'Your program' })).toBeVisible();
  }
});

test('a stage passed earlier is put away, and trying again forgets the pass and the program', async ({ page }) => {
  await page.goto(`${base}carry-a-pixel/`);
  await expect(page.locator('.course-stage-check')).toBeEnabled();
  const source = page.locator('.course-stage .sandbox-source');
  const start = await source.inputValue();
  await source.fill(`${start}\n; mine\n`);
  await page.evaluate(() => localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/pixel-sprites': { 'carry-a-pixel': 'passed', 'eight-positions': 'passed' } } })));
  await page.reload();

  const task = page.locator('.course-task');
  await expect(task).toContainText('You passed this stage.');
  await expect(page.locator('.course-stage')).toBeHidden();
  await expect(task.getByRole('link', { name: 'Next stage' })).toHaveAttribute('href', new RegExp(`${base}eight-positions/$`));

  // Their program can be read without giving anything up.
  const peek = task.getByRole('button', { name: 'Show my program' });
  await peek.click();
  await expect(page.locator('.course-stage')).toBeVisible();
  await expect(source).toHaveValue(/; mine/);
  await expect(page.locator('.course-editor-gutter').first()).toBeVisible();
  await task.getByRole('button', { name: 'Hide my program' }).click();
  await expect(page.locator('.course-stage')).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('code198x-courses')!).courses['assembly/pixel-sprites']['carry-a-pixel'])).toBe('passed');

  // Asking first, and backing out keeps everything.
  await task.getByRole('button', { name: 'Try it again' }).click();
  await task.getByRole('button', { name: 'Keep my pass' }).click();
  await expect(task.getByRole('button', { name: 'Try it again' })).toBeFocused();

  await task.getByRole('button', { name: 'Try it again' }).click();
  await task.getByRole('button', { name: 'Yes, reset this stage' }).click();
  await expect(page.locator('.course-stage-check')).toBeEnabled();
  await expect(page.locator('.course-stage')).toBeVisible();
  await expect(source).toHaveValue(start);
  await expect(page.locator('.course-task-done')).toHaveCount(0);
  // Only this stage is forgotten.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('code198x-courses')!).courses['assembly/pixel-sprites'])).toEqual({ 'eight-positions': 'passed' });
});

test('a question stage passed earlier is put away too', async ({ page }) => {
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/pixel-sprites': { 'eight-positions': 'passed' } } })));
  await page.goto(`${base}eight-positions/`);
  const task = page.locator('.course-task');
  await expect(task).toContainText('You passed this stage.');
  await expect(task.locator('.course-question')).toBeHidden();
  await expect(task.getByRole('button', { name: 'Show my program' })).toHaveCount(0);
  await task.getByRole('button', { name: 'Try it again' }).click();
  await task.getByRole('button', { name: 'Yes, reset this stage' }).click();
  await expect(task.locator('.course-question')).toBeVisible();
  await expect(task.getByRole('button', { name: 'Check my answer' })).toBeVisible();
});

test('a passed stage with no saved program offers the solution instead', async ({ page }) => {
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/pixel-sprites': { 'screen-address': 'passed' } } })));
  await page.goto(`${base}screen-address/`);
  const task = page.locator('.course-task');
  await expect(page.locator('.course-stage-check')).toBeEnabled();
  await expect(task.getByRole('button', { name: 'Show my program' })).toHaveCount(0);
  await task.getByRole('button', { name: 'Show the solution' }).click();
  await expect(page.locator('.course-stage-answer')).toContainText('Three rrca lines');
  await expect(page.locator('.course-stage .sandbox-source')).toHaveValue(/rrca\s*\n\s*rrca\s*\n\s*rrca/);
  // Looking at the answer does not undo the pass.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('code198x-courses')!).courses['assembly/pixel-sprites']['screen-address'])).toBe('passed');
});

for (const [name, address, title] of [
  ['Spectrum', '/systems/sinclair-zx-spectrum/basic/meet-basic/keep-moving/polling/', 'Meet BASIC: '],
  ['BBC', '/systems/bbc-micro/basic/meet-bbc-basic/a-word-of-your-own/keep-it/', 'Meet BBC BASIC: Keep it'],
]) {
  test(`a ${name} stage asks for feedback, and names itself in the report`, async ({ page }) => {
    await page.goto(address);
    const line = page.locator('.course-feedback');
    await expect(line).toBeVisible();
    const report = new URL((await line.getByRole('link', { name: 'Report it on GitHub' }).getAttribute('href'))!);
    expect(report.origin + report.pathname).toBe('https://github.com/code198x/website/issues/new');
    expect(report.searchParams.get('title')).toContain(title);
    expect(report.searchParams.get('body')).toContain(address);
    await expect(line.getByRole('link', { name: 'tell us on Discord' })).toBeVisible();
  });
}
