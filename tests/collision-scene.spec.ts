import { test, expect, type Page } from '@playwright/test';

const open = async (page: Page) => {
  await page.goto('/vault/techniques/collision-detection/');
  const scene = page.locator('meteor-storm-collision');
  await expect(scene).toHaveAttribute('data-ready', '');
  return scene;
};

test('stepping the rock shows every way the three rules disagree', async ({ page }) => {
  const scene = await open(page);
  const verdicts = scene.locator('.verdict');
  const next = scene.locator('[data-next]');
  // Bounding boxes, the game's rule, shared pixels.
  await expect(verdicts).toHaveText(['Hit', 'Miss', 'Hit']);
  for (const expected of [['Hit', 'Miss', 'Miss'], ['Hit', 'Hit', 'Hit'], ['Hit', 'Hit', 'Miss']]) {
    await next.click();
    await expect(verdicts).toHaveText(expected);
  }
  await expect(next).toHaveText('Start again');
  await next.click();
  await expect(verdicts).toHaveText(['Hit', 'Miss', 'Hit']);
});

test('the rock can be dragged clear of the ship, and nudged by key and by button', async ({ page }) => {
  const scene = await open(page);
  const rock = scene.locator('[data-rock]');
  await rock.scrollIntoViewIfNeeded();
  const box = (await rock.locator('path').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + box.width, y - box.height, { steps: 5 });
  await page.mouse.up();
  await expect(scene.locator('.verdict')).toHaveText(['Miss', 'Miss', 'Miss']);

  await scene.locator('[data-next]').click();
  await expect(rock).toHaveAttribute('transform', 'translate(11 -7)');
  await scene.locator('svg.scene').focus();
  await page.keyboard.press('ArrowRight');
  await expect(rock).toHaveAttribute('transform', 'translate(12 -7)');
  await scene.getByRole('button', { name: 'Down' }).click();
  await expect(rock).toHaveAttribute('transform', 'translate(12 -6)');
  await expect(scene.locator('[data-result]')).toHaveText('Bounding boxes: Hit. The game’s rule: Hit. Shared pixels: Hit.');
});

test('choosing a rule draws that rule alone, and choosing it again clears it', async ({ page }) => {
  const scene = await open(page);
  for (const rule of ['box', 'game', 'pixels']) {
    const button = scene.locator(`[data-rule=${rule}]`);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(scene.locator('[data-draws][visibility=visible]')).toHaveCount(1);
    await expect(scene.locator(`[data-draws=${rule}]`)).toHaveAttribute('visibility', 'visible');
    await button.click();
    await expect(scene.locator('[data-draws][visibility=visible]')).toHaveCount(0);
  }
});

test('each verdict explains itself on the picture, and switching rules leaves the rock where it is', async ({ page }) => {
  const scene = await open(page);
  const reason = scene.locator('[data-reason]');
  const rock = scene.locator('[data-rock]');
  const size = (part: string) => scene.locator(part).evaluate((element) => {
    const box = (element as SVGGraphicsElement).getBBox();
    return box.width + box.height;
  });
  await scene.locator('[data-rule=box]').click();
  await expect(reason).toHaveText('The boxes overlap by 9 × 4 pixels.');
  expect(await size('[data-draws=box] [data-meet]')).toBeGreaterThan(0);
  await expect(scene.locator('[data-result]')).toHaveText('Bounding boxes: Hit. The boxes overlap by 9 × 4 pixels.');

  await scene.locator('[data-rule=game]').click();
  await expect(rock).toHaveAttribute('transform', 'translate(11 -7)');
  await expect(reason).toHaveText('The smaller boxes touch, but don’t overlap.');
  expect(await size('[data-draws=game] [data-meet]')).toBe(0);
  expect(await size('[data-draws=game] [data-gap]')).toBeGreaterThan(0);

  await scene.locator('[data-rule=pixels]').click();
  await expect(reason).toHaveText('One pixel belongs to both.');
  await scene.locator('svg.scene').focus();
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowUp');
  await expect(reason).toHaveText(/^No pixel is shared\. The nearest miss by \d+ pixels?( across and \d+ down)?\.$/);
  expect(await size('[data-draws=pixels] [data-gap]')).toBeGreaterThan(0);
  await expect(scene.locator('[data-result]')).toContainText('Shared pixels: Miss. No pixel is shared.');

  await scene.locator('[data-rule=pixels]').click();
  await expect(reason).toBeEmpty();
});
