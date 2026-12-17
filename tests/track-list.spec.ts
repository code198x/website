import { test, expect } from '@playwright/test';

// A track's page lists its opening course, courses and games as one ordered list.
const route = '/systems/sinclair-zx-spectrum/assembly/';

test('a track is one ordered list of its opening course, courses and games', async ({ page }) => {
  await page.goto(route);
  const rows = page.locator('.track-row');
  await expect(rows.locator('strong')).toHaveText(['Meet the Machine', 'Meet Assembly', 'A sprite at any pixel', 'Meteor Storm']);
  // The machine's course is shared with the BASIC track: optional, and outside the numbering.
  await expect(rows.nth(0)).toContainText('Optional · shared by this machine’s tracks · 5 stages');
  await expect(rows.locator('.track-number')).toHaveText(['', '1', '2', '3']);
  await expect(rows.nth(1)).toContainText('Opening course · 8 lessons');
  await expect(rows.nth(2)).toContainText('Course · 6 stages · about 38 minutes');
  await expect(rows.nth(2)).toContainText('For Meteor Storm');
  await expect(rows.nth(3)).toContainText('Game · 36 units');
  await expect(rows.locator('.track-state-words')).toHaveText(['Not started', 'Not started', 'Not started', 'Not started']);
  await expect(page.locator('.track-continue')).toHaveText('Start: Meet Assembly →');
  for (const shot of await page.locator('.track-shot').all()) {
    await shot.scrollIntoViewIfNeeded();
    await expect.poll(() => shot.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }
});

test('each row shows the learner’s progress, and one button carries on from the first unfinished row', async ({ page }) => {
  await page.goto(route);
  await page.evaluate(() => {
    localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'assembly/pixel-sprites': { 'carry-a-pixel': 'passed', 'eight-positions': 'passed', 'screen-address': 'shown' } } }));
    localStorage.setItem('code198x-progress', JSON.stringify(Object.fromEntries(Array.from({ length: 8 }, (_, n) => [`/systems/sinclair-zx-spectrum/assembly/meet-assembly/unit-0${n + 1}`, true]))));
  });
  await page.reload();
  await expect(page.locator('.track-state-words')).toHaveText(['Not started', 'Finished', '2 of 6 stages passed', 'Not started']);
  await expect(page.locator('.track-tally')).toHaveText('1 of 3 finished');
  const carryOn = page.locator('.track-continue');
  await expect(carryOn).toHaveText('Carry on: A sprite at any pixel');
  await expect(carryOn).toHaveAttribute('href', /\/systems\/sinclair-zx-spectrum\/assembly\/pixel-sprites\/$/);
  await expect(page.locator('.track-row[data-next] strong')).toHaveText('A sprite at any pixel');
});

test('an optional shared course shows its own progress and stays out of the route’s tally', async ({ page }) => {
  await page.goto(route);
  await page.evaluate(() => {
    localStorage.setItem('code198x-courses', JSON.stringify({ version: 1, courses: { 'machine/meet-the-machine': { 'a-machine-from-1982': 'passed' } } }));
  });
  await page.reload();
  await expect(page.locator('.track-state-words').first()).toHaveText('1 of 5 stages passed');
  // Nothing on the route itself is started, so the start button keeps its first step.
  await expect(page.locator('.track-tally')).toHaveText('');
  await expect(page.locator('.track-continue')).toHaveText('Start: Meet Assembly →');
});

test('the BASIC track starts with its two courses, and the machine page lists its own', async ({ page }) => {
  await page.goto('/systems/sinclair-zx-spectrum/basic/');
  const shared = page.locator('.track-row');
  await expect(shared.locator('strong')).toHaveText(['Meet the Machine', 'Meet BASIC']);
  await expect(shared.locator('a').nth(0)).toHaveAttribute('href', '/systems/sinclair-zx-spectrum/machine/meet-the-machine/');
  await expect(shared.locator('a').nth(1)).toHaveAttribute('href', '/systems/sinclair-zx-spectrum/basic/meet-basic/');
  await expect(shared.nth(1)).toContainText('Course · 22 stages');
  await expect(shared.nth(1)).toContainText('For Bright Spark');
  // The games keep their own groups below, without the course.
  await expect(page.getByRole('heading', { name: 'The games' })).toBeVisible();
  await page.goto('/systems/sinclair-zx-spectrum/machine/');
  await expect(page.locator('.track-row')).toContainText('Course · 5 stages');
});
