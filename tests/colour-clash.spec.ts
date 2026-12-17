import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/learn/');
  await expect(page.locator('colour-clash')).toHaveAttribute('data-ready', '');
});

test('one more pixel changes a whole square, and going back undoes it', async ({ page }) => {
  const clash = page.locator('colour-clash');
  const red = clash.locator('.red');
  await clash.locator('.scene').focus();
  for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowRight');
  await expect(clash).toHaveAttribute('data-clashes', '0');
  const wall = await red.getAttribute('d');
  await clash.getByRole('button', { name: 'Right' }).click();
  await expect(clash).toHaveAttribute('data-clashes', '2');
  await expect(clash.locator('[data-result]')).toContainText('room for two, so the bricks turn white');
  expect(await red.getAttribute('d')).not.toBe(wall);

  await clash.getByRole('button', { name: 'red', exact: true }).click();
  await expect(clash.locator('[data-result]')).toContainText('the ghost turns red');
  await clash.getByRole('button', { name: 'Left' }).click();
  await expect(clash).toHaveAttribute('data-clashes', '0');
  expect(await red.getAttribute('d')).toBe(wall);
});

test('the ghost can be dragged into the wall without scrolling the page', async ({ page }) => {
  const clash = page.locator('colour-clash');
  await clash.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  const ghost = (await clash.locator('[data-ghost]').boundingBox())!;
  const pixel = ghost.width / 24;
  const [x, y] = [ghost.x + ghost.width / 2, ghost.y + ghost.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + pixel * 15, y - pixel * 4, { steps: 5 });
  await page.mouse.up();
  await expect(clash).not.toHaveAttribute('data-clashes', '0');
  await expect(clash.locator('[data-ghost]')).toHaveAttribute('transform', 'translate(35 12)');
  await expect(clash.locator('[data-ghost]')).toHaveCSS('touch-action', 'none');
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('the scene and everything that changes it fit one screen', async ({ page }) => {
  const clash = page.locator('colour-clash');
  await clash.locator('.scene').evaluate((scene) => scene.scrollIntoView({ block: 'start' }));
  for (const part of ['.scene', '[data-controls]', '[data-result]']) await expect(clash.locator(part)).toBeInViewport({ ratio: 0.99 });
});

test('without JavaScript, two pictures show both outcomes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/learn/`);
  await expect(page.getByText('The bricks turn white')).toBeVisible();
  await expect(page.getByText('The ghost turns red')).toBeVisible();
  await expect(page.locator('colour-clash [data-controls]')).toBeHidden();
  await context.close();
});
