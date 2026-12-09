import { test, expect, type Page } from '@playwright/test';

const preview = '/catalogue/course-stage/';
/** The deciding question of the pixel sprite course's second stage. It has three versions. */
const deciding = (page: Page) => page.locator('.course-question[data-stage="eight-positions"]');
/** The prediction that opens its fifth stage; it records no progress. */
const opening = (page: Page) => page.locator('.course-question[data-stage="flip-to-move"]');
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('code198x-courses') ?? '');
const check = (page: Page) => deciding(page).getByRole('button', { name: 'Check my answer' });
const result = (page: Page) => deciding(page).locator('.course-question-result');
const another = (page: Page) => deciding(page).getByRole('button', { name: 'Try another question' });

// The first version's choices, and the second version's right answer.
const RIGHT = '00000111 11101000';
const WRONG = '00001111 11010000';
const SECOND_RIGHT = '00010110 01100000';

test.beforeEach(async ({ page }) => {
  await page.goto(preview);
  await expect(deciding(page)).toHaveAttribute('data-ready', '');
});

test('the right answer first time passes the stage, and says why it is right', async ({ page }) => {
  await deciding(page).getByLabel(RIGHT).check();
  await check(page).click();
  await expect(result(page)).toContainText('Yes.');
  await expect(result(page)).toHaveAttribute('data-outcome', 'passed');
  await expect.poll(() => stored(page)).toContain('passed');
});

test('a wrong answer says why, and the same question cannot then be passed by trying the rest', async ({ page }) => {
  await deciding(page).getByLabel(WRONG).check();
  await check(page).click();
  await expect(result(page)).toContainText('It needs one more.');
  await expect(deciding(page).getByLabel(RIGHT)).toBeDisabled();
  await check(page).click();
  expect(await stored(page)).not.toContain('eight-positions');
  await expect(another(page)).toBeVisible();
});

test('after a wrong answer, a fresh question can be passed first time', async ({ page }) => {
  await deciding(page).getByLabel(WRONG).check();
  await check(page).click();
  await another(page).click();
  await expect(deciding(page).locator('legend:visible')).toContainText('A different picture');
  await expect(result(page)).toBeHidden();
  await deciding(page).getByLabel(SECOND_RIGHT).check();
  await check(page).click();
  await expect(result(page)).toHaveAttribute('data-outcome', 'passed');
  await expect.poll(() => stored(page)).toContain('passed');
});

test('reloading after a wrong answer brings a fresh question, not the one already seen answered', async ({ page }) => {
  await deciding(page).getByLabel(WRONG).check();
  await check(page).click();
  await expect(another(page)).toBeVisible();
  await page.reload();
  await expect(deciding(page)).toHaveAttribute('data-ready', '');
  await expect(deciding(page).locator('legend:visible')).toContainText('A different picture');
});

test('checking with nothing picked asks for an answer, and does not spend the question', async ({ page }) => {
  await check(page).click();
  await expect(result(page)).toContainText('Pick one of the answers first.');
  await deciding(page).getByLabel(RIGHT).check();
  await check(page).click();
  await expect(result(page)).toHaveAttribute('data-outcome', 'passed');
});

test('"Show me" marks the answer, records it as shown, and offers a fresh question', async ({ page }) => {
  await deciding(page).getByRole('button', { name: 'Show me' }).click();
  await expect(deciding(page).getByLabel(RIGHT)).toBeChecked();
  await check(page).click();
  await expect.poll(() => stored(page)).toContain('shown');
  expect(await stored(page)).not.toContain('passed');
  await expect(another(page)).toBeVisible();
});

test('an opening question records no progress and can be answered again', async ({ page }) => {
  const answer = opening(page).getByRole('button', { name: 'Check my answer' });
  await opening(page).getByLabel('A gap: the star is gone').check();
  await answer.click();
  await expect(opening(page).locator('.course-question-result')).toContainText('Not quite.');
  await opening(page).getByLabel('The star', { exact: true }).check();
  await answer.click();
  await expect(opening(page).locator('.course-question-result')).toContainText('Flipping twice always puts back what was there.');
  expect(await stored(page)).not.toContain('flip-to-move');
  await expect(opening(page).getByRole('button', { name: /Move on|Skip|Try another/ })).toHaveCount(0);
});

test('the question can be answered with the keyboard alone', async ({ page }) => {
  await deciding(page).locator('input[type=radio]:visible').first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(check(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(result(page)).toBeVisible();
  await deciding(page).screenshot({ path: 'test-results/course-question.png' });
});
