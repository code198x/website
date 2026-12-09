import { test, expect } from '@playwright/test';

// A track's page lists its opening course, courses and games as one ordered list.
const route = '/systems/sinclair-zx-spectrum/assembly/';

test('a track is one ordered list of its opening course, courses and games', async ({ page }) => {
  await page.goto(route);
  const rows = page.locator('.track-row');
  await expect(rows.locator('strong')).toHaveText(['Meet Assembly', 'A sprite at any pixel', 'Meteor Storm']);
  await expect(rows.nth(0)).toContainText('Opening course · 8 lessons');
  await expect(rows.nth(1)).toContainText('Course · 6 stages · about 38 minutes');
  await expect(rows.nth(1)).toContainText('For Meteor Storm');
  await expect(rows.nth(2)).toContainText('Game · 36 units');
  await expect(rows.locator('.track-state-words')).toHaveText(['Not started', 'Not started', 'Not started']);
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
  await expect(page.locator('.track-state-words')).toHaveText(['Finished', '2 of 6 stages passed', 'Not started']);
  await expect(page.locator('.track-tally')).toHaveText('1 of 3 finished');
  const carryOn = page.locator('.track-continue');
  await expect(carryOn).toHaveText('Carry on: A sprite at any pixel');
  await expect(carryOn).toHaveAttribute('href', /\/systems\/sinclair-zx-spectrum\/assembly\/pixel-sprites\/$/);
  await expect(page.locator('.track-row[data-next] strong')).toHaveText('A sprite at any pixel');
});
