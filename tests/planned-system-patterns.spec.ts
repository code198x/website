import { test, expect } from '@playwright/test';

test.describe('patterns from planned system pages', () => {
  // Both the link and the machine-filtered results should work without scripts.
  test.use({ javaScriptEnabled: false });

  for (const [slug, name] of [
    ['acorn-electron', 'Acorn Electron'],
    ['mattel-aquarius', 'Mattel Aquarius'],
    ['jupiter-ace', 'Jupiter Ace'],
  ]) {
    test(`${name} links to its own working examples`, async ({ page }) => {
      await page.goto(`/systems/${slug}/`);
      const section = page.getByRole('region', { name: 'What you can explore now' });
      await expect(section).toContainText('There are no published Code198x lessons');
      const link = section.getByRole('link', { name: `Browse ${name} patterns` });
      await expect(link).toHaveAttribute('href', `/patterns/platform/${slug}/`);
      await link.click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name} patterns.`);
      const rows = page.locator('[data-pattern]:visible');
      await expect(rows.first()).toBeVisible();
      const platforms = await rows.evaluateAll(items => items.map(item => item.getAttribute('data-platform')));
      expect(new Set(platforms)).toEqual(new Set([slug]));
    });
  }

  test('Camputers Lynx does not link to an empty catalogue', async ({ page }) => {
    await page.goto('/systems/camputers-lynx/');
    const section = page.getByRole('region', { name: 'What you can explore now' });
    await expect(section).toBeVisible();
    await expect(section.getByRole('link', { name: /browse .* patterns/i })).toHaveCount(0);
  });
});
