import { test, expect } from '@playwright/test';

/* The page-not-found page shows one machine's real capture, through windows
   onto it. These hold the rules a capture is shown under (umbrella identity
   §7): whole multiples of its pixels, and its words available as text. */
const links = [
  ['Go to the homepage', '/'],
  ['Start learning', '/start-here'],
  ['Browse systems', '/systems'],
  ['Explore the Vault', '/vault'],
];

for (const machine of ['zx', 'c64']) for (const width of [1440, 820, 390, 340]) {
  test(`${machine} at ${width}px: one screen, real words, whole pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/not-a-real-page/?machine=${machine}`);
    const screens = page.locator('.machine-404 .screen:visible');
    await expect(screens).toHaveCount(1);
    await expect(screens).toHaveAttribute('data-machine', machine);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    for (const [name, href] of links) {
      await expect(page.getByRole('link', { name, exact: true }).and(screens.locator('a'))).toHaveAttribute('href', href);
    }
    const crops = await screens.locator('.crop').evaluateAll((elements) => elements.map((crop) => {
      const image = crop.querySelector('img')!;
      const box = crop.getBoundingClientRect();
      return { loaded: image.naturalWidth > 0, scale: image.getBoundingClientRect().width / image.naturalWidth, right: box.right, width: box.width };
    }));
    expect(crops.length).toBe(6);
    for (const crop of crops) {
      expect(crop.loaded).toBe(true);
      expect(Number.isInteger(crop.scale), `scale ${crop.scale}`).toBe(true);
      expect(crop.right).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('a visit with no machine asked for shows exactly one', async ({ page }) => {
  await page.goto('/not-a-real-page/');
  await expect(page.locator('.machine-404 .screen:visible')).toHaveCount(1);
  await expect(page.locator('h1:visible')).toHaveCount(1);
});
