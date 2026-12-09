import { test, expect, type Page } from '@playwright/test';

const preview = '/catalogue/course-stage/';
/** The deciding question of the pixel sprite course's second stage. */
const deciding = (page: Page) => page.locator('.course-question[data-stage="eight-positions"]');
/** The prediction that opens its fifth stage; it records no progress. */
const opening = (page: Page) => page.locator('.course-question[data-stage="flip-to-move"]');
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('code198x-courses') ?? '');

test.beforeEach(async ({ page }) => {
  await page.goto(preview);
  await expect(deciding(page)).toHaveAttribute('data-ready', '');
});

test('a wrong choice says why it is wrong, and does not pass the stage', async ({ page }) => {
  await deciding(page).getByLabel('00001111 11010000').check();
  await deciding(page).getByRole('button', { name: 'Check my answer' }).click();
  await expect(deciding(page).locator('.course-question-result')).toContainText('That is copy 4 again');
  expect(await stored(page)).not.toContain('eight-positions');
});

test('the right choice says why it is right, and passes the stage', async ({ page }) => {
  await deciding(page).getByLabel('00000111 11101000').check();
  await deciding(page).getByRole('button', { name: 'Check my answer' }).click();
  await expect(deciding(page).locator('.course-question-result')).toContainText('Yes.');
  await expect(deciding(page).locator('.course-question-result')).toHaveAttribute('data-outcome', 'passed');
  await expect.poll(() => stored(page)).toContain('passed');
});

test('checking with nothing picked asks for an answer', async ({ page }) => {
  await deciding(page).getByRole('button', { name: 'Check my answer' }).click();
  await expect(deciding(page).locator('.course-question-result')).toContainText('Pick one of the answers first.');
});

test('"Show me" marks the answer, and checking it afterwards is not a pass', async ({ page }) => {
  await deciding(page).getByRole('button', { name: 'Show me' }).click();
  await expect(deciding(page).getByLabel('00000111 11101000')).toBeChecked();
  await deciding(page).getByRole('button', { name: 'Check my answer' }).click();
  await expect.poll(() => stored(page)).toContain('shown');
  expect(await stored(page)).not.toContain('passed');
});

test('an opening question records no progress', async ({ page }) => {
  await opening(page).getByLabel('The star', { exact: true }).check();
  await opening(page).getByRole('button', { name: 'Check my answer' }).click();
  await expect(opening(page).locator('.course-question-result')).toContainText('Flipping twice always puts back what was there.');
  expect(await stored(page)).not.toContain('flip-to-move');
  await expect(opening(page).getByRole('button', { name: /Move on|Skip/ })).toHaveCount(0);
});

test('the question can be answered with the keyboard alone', async ({ page }) => {
  await deciding(page).locator('input[type=radio]').first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(deciding(page).getByRole('button', { name: 'Check my answer' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(deciding(page).locator('.course-question-result')).toBeVisible();
  await deciding(page).screenshot({ path: 'test-results/course-question.png' });
});
