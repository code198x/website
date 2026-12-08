import { test, expect } from '@playwright/test';

/**
 * When a search finds nothing, the panel shows a machine waiting at its
 * prompt: a window onto a real capture. A capture is evidence, so the window
 * must show it at a whole multiple of its pixels, and only when the search
 * really is empty.
 */
for (const width of [1440, 340]) {
  test(`an empty search shows one machine's prompt at twice its pixels, at ${width}px @built`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const modal = page.locator('.search-modal');
    const input = modal.getByRole('textbox', { name: 'Search', exact: true });
    await expect(input).toBeFocused();
    const prompt = modal.locator('.search-empty');
    await expect(prompt).toBeHidden();

    await input.fill('Asm198x');
    await expect(modal.locator('.pagefind-ui__result-link').first()).toBeVisible({ timeout: 15000 });
    await expect(prompt).toBeHidden();

    // Quotes ask for an exact phrase; without them Pagefind falls back to short prefixes.
    await input.fill('"zzzxqnonexistentsearch198x"');
    await expect(modal.locator('.pagefind-ui__message')).toContainText(/no results/i);
    await expect(prompt).toBeVisible();

    const crops = modal.locator('.search-empty-crop:visible');
    await expect(crops).toHaveCount(1);
    const image = crops.locator('img');
    await expect(image).toHaveJSProperty('complete', true);
    const shown = await crops.evaluate((crop) => {
      const img = crop.querySelector('img')!;
      const box = crop.getBoundingClientRect();
      const drawn = img.getBoundingClientRect();
      const panel = crop.closest('.search-container')!;
      return {
        scaleX: drawn.width / img.naturalWidth,
        scaleY: drawn.height / img.naturalHeight,
        width: box.width,
        height: box.height,
        fits: box.right <= panel.getBoundingClientRect().right,
        sideways: panel.scrollWidth > panel.clientWidth,
      };
    });
    expect(shown.scaleX).toBe(2);
    expect(shown.scaleY).toBe(2);
    expect(shown.width).toBe(256);
    expect(shown.height).toBe(64);
    expect(shown.fits).toBe(true);
    expect(shown.sideways).toBe(false);

    await input.fill('');
    await expect(prompt).toBeHidden();
  });
}
