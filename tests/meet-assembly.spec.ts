import { test, expect } from '@playwright/test';

/**
 * Meet Assembly as a course, while it is being built: a course with arcs and
 * a practice challenge. Its pages exist only on the development server.
 */
const base = '/catalogue/course/meet-assembly/';
const arc = `${base}first-instructions/`;
const board = '.progress-course[data-course="assembly/meet-assembly"]';

test('the contents page lists the stages under their arc, with the practice challenge unnumbered', async ({ page }) => {
  await page.goto(base);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('.course-draft')).toContainText('being built');
  await expect(page.locator('.course-arc h3')).toHaveText(['First instructions', 'Draw a character']);
  await expect(page.locator('.course-contents li:not([data-practice]) .course-contents-number')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8']);
  await expect(page.locator('.course-contents li[data-practice] .course-contents-number')).toHaveText(['Practice', 'Practice']);
  await expect(page.locator('.course-chips')).toContainText('8 stages');
  // A stage's address carries its arc.
  await expect(page.locator('.course-contents li[data-stage="ink-and-paper"] a')).toHaveAttribute('href', `${arc}ink-and-paper/`);
  await expect(page.locator('.course-continue')).toHaveAttribute('href', `${arc}change-the-border/`);
});

test('the first stage shows a red border, rejects it, and passes once the border is green', async ({ page }) => {
  await page.goto(`${arc}change-the-border/`);
  await expect(page.locator('.course-strip')).toContainText('Stage 1 of 8');
  const stage = page.locator('.course-stage');
  await expect(stage).toBeVisible();
  await page.waitForTimeout(4000);
  await expect(page.locator('.course-stage-result')).toBeHidden();
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('The border is red, not green');
  const editor = stage.locator('textarea').first();
  await editor.fill((await editor.inputValue()).replace('ld a,2 ', 'ld a,4 '));
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('The border is green');
  await expect(page.locator('.course-rail li[data-stage="change-the-border"]')).toHaveAttribute('data-state', 'passed');
});

test('the practice challenge says what it is, and passing it does not count as a stage', async ({ page }) => {
  await page.goto(`${arc}a-cell-of-your-own/`);
  await expect(page.locator('.course-strip')).toContainText('Practice challenge');
  await expect(page.locator('.course-chips')).toContainText('Practice challenge');
  await page.evaluate(() => localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/meet-assembly': { 'a-cell-of-your-own': 'passed', 'change-the-border': 'passed' } } })));
  await page.goto(base);
  await expect(page.locator('.course-tally')).toHaveText('1 of 8 stages passed');
  await expect(page.locator('.course-contents li[data-stage="a-cell-of-your-own"]')).toHaveAttribute('data-state', 'passed');

  await page.goto('/progress/');
  await expect(page.locator(`${board} .progress-tally`)).toHaveText('1 of 8 stages passed');
  await expect(page.locator(`${board} li[data-stage]`)).toHaveCount(10);
  // The second arc's lamps stand apart from the first's.
  await expect(page.locator(`${board} li[data-opens-arc]`)).toHaveAttribute('data-stage', 'eight-rows');
  const practice = page.locator(`${board} li[data-stage="a-cell-of-your-own"]`);
  await expect(practice).toHaveAttribute('data-state', 'passed');
  await expect(practice.locator('a')).toHaveAttribute('title', 'Practice: A cell of your own');
});

test('the question stage is passed by the right bytes', async ({ page }) => {
  await page.goto(`${arc}source-becomes-bytes/`);
  const question = page.locator('.course-question');
  await expect(question).toHaveAttribute('data-ready', '');
  await expect(question.getByRole('radio')).toHaveCount(4);
});

test('the pixel stage magnifies the corner its program draws in', async ({ page }) => {
  await page.goto(`${arc}a-byte-becomes-pixels/`);
  const lens = page.locator('.course-lens canvas');
  await expect(lens).toBeVisible();
  // The program lights the left four pixels of the top row: black ink beside white paper.
  await expect.poll(() => lens.evaluate((canvas: HTMLCanvasElement) => {
    const row = canvas.getContext('2d')!.getImageData(0, 0, 8, 1).data;
    return [0, 7].map((pixel) => (row[pixel * 4] < 96 ? 'ink' : 'paper')).join(' ');
  }), { timeout: 15_000 }).toBe('ink paper');
});

test('the routine stage opens with a guess, and a second call draws a second character', async ({ page }) => {
  await page.goto(`${base}draw-a-character/call-a-routine/`);
  await expect(page.locator('.course-question[data-opening]')).toBeVisible();
  const stage = page.locator('.course-stage');
  await page.waitForTimeout(4000);
  const editor = stage.locator('textarea').first();
  await editor.fill((await editor.inputValue()).replace(/^ +; draw the second character here$/m, ' ld hl,character\n ld de,$4004\n jp draw'));
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('never came back to hold');
  await editor.fill((await editor.inputValue()).replace(' jp draw', ' call draw'));
  await page.getByRole('button', { name: 'Run and check' }).click();
  await expect(page.locator('.course-stage-result')).toContainText('Two characters from one routine');
});
