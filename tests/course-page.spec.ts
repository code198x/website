import { test, expect } from '@playwright/test';

/** The prototype course page: contents, a stage, and progress carried between them. */
const base = '/catalogue/course/pixel-sprites/';

test('the course page lists its stages, and a passed stage shows there', async ({ page }) => {
  await page.goto(base);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A sprite at any pixel');
  await expect(page.locator('.course-contents li')).toHaveCount(5);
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
  await expect(page.locator('.course-tally')).toHaveText('1 of 5 stages passed');
  await expect(page.locator('.course-continue')).toHaveText('Carry on');
});

test('a coded stage opens with its prediction and holds its machine', async ({ page }) => {
  await page.goto(`${base}flip-to-move/`);
  await expect(page.locator('.course-question[data-opening]')).toBeVisible();
  await expect(page.locator('.course-stage')).toBeVisible();
  await page.screenshot({ path: 'test-results/course-page-coded-stage.png', fullPage: true });
});

test('stage 4 runs on arrival and shows its three ships', async ({ page }) => {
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
