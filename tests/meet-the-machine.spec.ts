import { test, expect } from '@playwright/test';

/** Meet the Machine: five stages of reading, each passed by answering one question. */
const base = '/systems/sinclair-zx-spectrum/machine/meet-the-machine/';

test('the course lists five stages and a right answer passes one', async ({ page }) => {
  await page.goto(base);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meet the Machine');
  await expect(page.locator('.course-contents li')).toHaveCount(5);
  await expect(page.locator('.course-contents img')).toHaveCount(0);

  await page.goto(`${base}two-colours-per-square/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two colours per square');
  // The stage is the briefing's own text, with its sources, then the question.
  await expect(page.getByRole('heading', { name: 'The rule that falls out of it' })).toBeVisible();
  await expect(page.locator('.course-body .sources')).toBeVisible();
  const question = page.locator('.course-question');
  await expect(question).toHaveAttribute('data-ready', '');
  await question.getByLabel('Each part of the figure takes the colours of the square it is in.').check();
  await question.getByRole('button', { name: 'Check my answer' }).click();
  await expect(page.locator('.course-rail li[data-stage="two-colours-per-square"]')).toHaveAttribute('data-state', 'passed');

  await page.goto(base);
  await expect(page.locator('.course-tally')).toHaveText('1 of 5 stages passed');
});

test('a wrong answer says why and offers a fresh question', async ({ page }) => {
  await page.goto(`${base}one-bit-of-sound/`);
  const question = page.locator('.course-question');
  await expect(question).toHaveAttribute('data-ready', '');
  await question.getByLabel('The sound chip is busy until the note ends.').check();
  await question.getByRole('button', { name: 'Check my answer' }).click();
  await expect(question).toContainText('A 48K Spectrum has no sound chip.');
  await expect(page.locator('.course-rail li[data-stage="one-bit-of-sound"]')).not.toHaveAttribute('data-state', 'passed');
});

test('each old lesson address goes to its stage', async ({ page }) => {
  await page.goto('/systems/sinclair-zx-spectrum/machine/meet-the-machine/unit-05');
  await expect(page).toHaveURL(/\/meet-the-machine\/where-48k-goes\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('48K, and where it goes');
});

test('the course has a row of lamps on the progress page', async ({ page }) => {
  await page.goto('/progress/');
  await expect(page.locator('[data-stage="between-two-frames"]')).toHaveCount(1);
});

test('ticks from the old lessons are kept, and the page says the course starts as new', async ({ page }) => {
  await page.goto('/progress/');
  await page.evaluate(() => localStorage.setItem('code198x-progress', JSON.stringify({ '/systems/sinclair-zx-spectrum/machine/meet-the-machine/unit-01/': true })));
  await page.reload();
  await expect(page.locator('.progress-lessons li')).toContainText(['These lessons are now a course']);
  await expect(page.locator('.progress-course[data-course="machine/meet-the-machine"] .progress-tally')).toHaveText('Not started');
});

test('the photograph’s credit is in the page and shows when its mark is reached', async ({ page }) => {
  await page.goto(base);
  const credit = page.locator('.course-credit');
  // Always in the page for a screen reader; shown to the eye on hover, tap or focus.
  await expect(credit).toContainText('Photo: Bill Bertram · CC BY-SA 2.5');
  await expect(credit.locator('.course-credit-text')).toHaveCSS('width', '1px');
  await credit.focus();
  await expect(credit.locator('.course-credit-text')).not.toHaveCSS('width', '1px');
  await expect(credit.getByRole('link', { name: 'Bill Bertram' })).toHaveAttribute('href', /commons\.wikimedia\.org/);
});

test('each stage in the list shows an estimated difficulty and a time', async ({ page }) => {
  await page.goto(base);
  const first = page.locator('.course-contents li').first();
  await expect(first.locator('.course-contents-level')).toContainText('Difficulty 1 of 5, estimated.');
  await expect(first.locator('.course-contents-pip[data-on]')).toHaveCount(1);
  await expect(first.locator('.course-contents-pip')).toHaveCount(5);
  await expect(first.locator('.course-contents-time')).toHaveText(/About\s*4 min\s*utes/);
});
