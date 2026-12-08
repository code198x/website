import { test, expect, type Page } from '@playwright/test';

/** Text and its own background must differ, or the label cannot be read. */
const readable = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const c = getComputedStyle(el);
    return c.color !== c.backgroundColor;
  });

test.describe('Systems panel under the bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('opens over the page without moving it, and Escape closes it', async ({ page }) => {
    await page.goto('/about/');
    const button = page.locator('.nav-links').getByRole('button', { name: 'Systems', exact: true });
    const panel = page.locator('#systems-panel');
    const top = () => page.locator('main').evaluate((el) => el.getBoundingClientRect().top);
    const before = await top();
    await expect(panel).toBeHidden();
    await button.click();
    await expect(panel).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(panel.getByRole('searchbox')).toBeFocused();
    expect(await top()).toBe(before);
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('names the systems with lessons and never lists the catalogue', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.nav-links .systems-toggle').click();
    const panel = page.locator('#systems-panel');
    await expect(panel.locator('.systems-live > li').first()).toBeVisible();
    const total = Number(await panel.getByRole('searchbox').getAttribute('data-systems-total'));
    expect(total).toBeGreaterThan(100);
    // Whatever the catalogue grows to, the panel links to a few dozen pages.
    expect(await panel.locator('a[href^="/systems/"]').count()).toBeLessThan(40);
    await expect(panel.getByRole('link', { name: `All ${total} systems` })).toHaveAttribute('href', '/systems');
  });

  test('finds a system by maker and caps what it shows', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.nav-links .systems-toggle').click();
    const panel = page.locator('#systems-panel');
    await panel.getByRole('searchbox').fill('sega');
    const results = panel.locator('.systems-result');
    await expect(results).toHaveCount(6);
    await expect(results.first()).toContainText('Sega');
    await expect(panel.locator('.systems-more')).toContainText('more');
    await expect(panel.locator('[data-systems-browse]')).toBeHidden();
    await panel.getByRole('searchbox').fill('no such machine');
    await expect(results).toHaveCount(0);
    await expect(panel.locator('.systems-none')).toContainText('No system matches');
    await panel.getByRole('searchbox').fill('');
    await expect(panel.locator('[data-systems-browse]')).toBeVisible();
  });

  test('a result leads to that system, and the panel is closed on arrival', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.nav-links .systems-toggle').click();
    await page.locator('#systems-panel').getByRole('searchbox').fill('commodore 64');
    await page.locator('#systems-panel .systems-result').first().click();
    await expect(page).toHaveURL(/\/systems\/commodore-64\/?$/);
    await expect(page.locator('#systems-panel')).toBeHidden();
  });

  test('a click on the page closes it', async ({ page }) => {
    await page.goto('/about/');
    await page.locator('.nav-links .systems-toggle').click();
    await page.mouse.click(700, 850);
    await expect(page.locator('#systems-panel')).toBeHidden();
  });
});

test.describe('Systems section in the menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('expands inside the menu and searches there', async ({ page }) => {
    await page.goto('/about/');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const panel = page.locator('#systems-panel-menu');
    await expect(panel).toBeHidden();
    await page.locator('#site-menu .systems-toggle').click();
    await expect(panel).toBeVisible();
    await panel.getByRole('searchbox').fill('1983');
    await expect(panel.locator('.systems-result').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  for (const [route, label] of [['/about/', 'the current page'], ['/systems/', 'Systems when it is current']] as const) {
    test(`every menu item can be read, including ${label}`, async ({ page }) => {
      await page.goto(route);
      await page.getByRole('button', { name: 'Menu', exact: true }).click();
      const items = page.locator('#site-menu nav > ul > li > :is(a, button)');
      for (let i = 0; i < await items.count(); i++) {
        expect(await readable(page, `#site-menu nav > ul > li:nth-child(${i + 1}) > :is(a, button)`), `item ${i + 1}`).toBe(true);
      }
      await page.locator('#site-menu .systems-toggle').click();
      expect(await readable(page, '#site-menu .systems-toggle')).toBe(true);
    });
  }
});

test('without scripts, Systems is a link to the directory', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('/about/');
  await expect(page.locator('.nav-links').getByRole('link', { name: 'Systems', exact: true })).toHaveAttribute('href', '/systems');
  await expect(page.locator('.nav-links .systems-toggle')).toBeHidden();
  await context.close();
});
