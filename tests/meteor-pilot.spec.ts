import { test, expect } from '@playwright/test';

const route = '/systems/sinclair-zx-spectrum/assembly/meteor-storm/';

test('Meteor Storm keeps every lesson and runs the finished game', async ({page}) => {
  await page.goto(route);
  await expect(page.locator('.milestone')).toHaveCount(7);
  const links = await page.locator('.milestone ol a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')));
  expect(links).toEqual(Array.from({length:36},(_,i) => route+'unit-'+String(i+1).padStart(2,'0')+'/'));
  await page.locator('.entry-links a[href="#play"]').click();
  await page.locator('.sandbox-run').click();
  await expect(page.locator('.sandbox-status')).toHaveText(/^Running/, {timeout:20000});
  await expect(page.locator('[data-value="phase"]')).toHaveText(/^\d+$/);
  await page.locator('a[href="#build"]').first().click();
  await expect(page).toHaveURL(/#build$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('change each model and test transfer outside the game', async ({page}) => {
  await page.goto(route+'#understand');
  await page.getByLabel('Available records').selectOption('2');
  await expect(page.locator('[data-rocks]')).toContainText('Overflow');
  await expect(page.locator('[data-queue]')).toContainText('3 s');
  await page.getByLabel('When busy').selectOption('drop');
  await expect(page.locator('[data-queue]')).toContainText('7 refused');
  await page.getByLabel('Boost rule').selectOption('skip');
  await expect(page.locator('[data-contact]')).toContainText('Missed');
  await page.getByLabel('Boost rule').selectOption('once');
  await expect(page.locator('[data-contact]')).toContainText('2 checks, 1 draw');
  await page.getByLabel('Check stock').check();
  await expect(page.locator('[data-stock]')).toContainText('−1');
  await page.getByLabel('Double the star').check();
  await expect(page.locator('[data-score]')).toContainText('Detour wins');
  await page.getByLabel('Minutes charged').fill('6');
  await expect(page.locator('[data-route]')).toContainText('Other wins');
});
