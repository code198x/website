import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/learn/');
  await expect(page.locator('colour-clash')).toHaveAttribute('data-ready', '');
});

test('it asks first, then shows one more pixel changing whole squares beside the prediction', async ({ page }) => {
  const clash = page.locator('colour-clash');
  const red = clash.locator('.red');
  await expect(clash.locator('[data-controls]')).toBeHidden();
  await expect(clash).toHaveAttribute('data-clashes', '0');
  const wall = await red.getAttribute('d');
  await clash.getByRole('button', { name: 'Only the pixels it covers change.' }).click();
  await expect(clash).toHaveAttribute('data-clashes', '2');
  await expect(clash.locator('[data-compare]')).toContainText('You said: Only the pixels it covers change.');
  await expect(clash.locator('[data-compare]')).toContainText('Not quite. Whole squares changed');
  await expect(clash.locator('[data-compare]')).toBeFocused();
  await expect(clash.locator('[data-result]')).toContainText('room for two, so the bricks turn white');
  expect(await red.getAttribute('d')).not.toBe(wall);

  await clash.getByRole('button', { name: 'The wall' }).click();
  await expect(clash.locator('[data-result]')).toContainText('the ghost turns red');
  await clash.getByRole('button', { name: 'Left' }).click();
  await expect(clash).toHaveAttribute('data-clashes', '0');
  expect(await red.getAttribute('d')).toBe(wall);
});

test('the question can be skipped, or answered by moving the ghost', async ({ page }) => {
  const clash = page.locator('colour-clash');
  await clash.getByRole('button', { name: 'Skip, and move the ghost myself' }).click();
  await expect(clash.locator('[data-predict]')).toBeHidden();
  await expect(clash.locator('.scene')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(clash).toHaveAttribute('data-clashes', '2');
  await expect(clash.locator('[data-compare]')).toBeHidden();

  await page.reload();
  await clash.locator('.scene').focus();
  await page.keyboard.press('ArrowRight');
  await expect(clash.locator('[data-predict]')).toBeHidden();
  await expect(clash.locator('[data-controls]')).toBeVisible();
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
  await expect(clash.locator('[data-ghost]')).toHaveAttribute('transform', 'translate(39 12)');
  await expect(clash.locator('[data-ghost]')).toHaveCSS('touch-action', 'none');
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('the scene and everything that changes it fit one screen', async ({ page }) => {
  const clash = page.locator('colour-clash');
  await clash.locator('.scene').evaluate((scene) => scene.scrollIntoView({ block: 'start' }));
  for (const part of ['.scene', '[data-predict]']) await expect(clash.locator(part)).toBeInViewport({ ratio: 0.99 });
  await clash.getByRole('button', { name: 'Whole squares change colour, bricks and all.' }).click();
  await expect(clash.locator('[data-compare]')).toContainText('Yes. Every pixel in a square shares its two colours.');
  await clash.locator('.scene').evaluate((scene) => scene.scrollIntoView({ block: 'start' }));
  for (const part of ['.scene', '[data-compare]', '[data-controls]', '[data-result]']) await expect(clash.locator(part)).toBeInViewport({ ratio: 0.99 });
});

test('without JavaScript, two pictures show both outcomes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/learn/`);
  await expect(page.getByText('The bricks turn white')).toBeVisible();
  await expect(page.getByText('The ghost turns red')).toBeVisible();
  await expect(page.locator('colour-clash [data-controls]')).toBeHidden();
  await expect(page.locator('colour-clash [data-predict]')).toBeHidden();
  await context.close();
});
