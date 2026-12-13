import { existsSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const projects = [
  ['commodore-64/basic/safe-cracker', 6, 3, 'Open the safe'],
  ['sinclair-zx-spectrum/basic/locksmith', 9, 3, 'Open the lock'],
  ['sinclair-zx-spectrum/assembly/meteor-storm', 36, 7, 'Keep boosting'],
  ['nintendo-entertainment-system/assembly/dash', 17, 2, 'Zero remain'],
  ['commodore-amiga/assembly/flock', 18, 2, 'A ferry supports'],
] as const;
for (const [path, count, milestones, both] of projects) {
  test(path + ' shares the project journey', async ({ page }) => {
    const url = '/systems/' + path + '/';
    const response = await page.goto(url);
    expect(response?.status()).toBe(200);
    await expect(page.locator('.milestone')).toHaveCount(milestones);
    await expect(page.locator('.milestone ol a')).toHaveCount(count);
    const lab = page.locator('decision-lab');
    await expect(lab).toHaveCount(1);
    const boxes = lab.getByRole('checkbox');
    for (const i of [1, 3, 2, 0]) {
      await boxes.nth(0).setChecked(!!(i & 2));
      await boxes.nth(1).setChecked(!!(i & 1));
      const result = await lab
        .locator('tbody tr')
        .nth(i)
        .locator('td')
        .last()
        .textContent();
      await expect(lab.locator('output')).toHaveText(result!);
      if (i === 3) await expect(lab.locator('output')).toContainText(both);
    }
    await lab.locator('summary').click();
    const links = await page
      .locator('.map a[href$="#understand"]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')).sort());
    expect(links).toEqual(
      expect.arrayContaining(
        projects
          .filter(([p]) => p !== path)
          .map(([p]) => '/systems/' + p + '/#understand'),
      ),
    );
    expect(links).not.toContain(url + '#understand');
    await expect(page.locator('#projects article')).toHaveCount(2);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (path.endsWith('locksmith')) {
      await page.locator('.listing-run').click();
      await expect(page.locator('.machine-status')).toContainText('Running', {
        timeout: 15000,
      });
    }
    const file = path.endsWith('dash')
      ? 'dash.nes'
      : path.endsWith('flock')
        ? 'flock.adf'
        : path.endsWith('safe-cracker')
          ? 'safe-cracker.prg'
          : null;
    const staged =
      '/code-samples/' +
      path +
      '/unit-' +
      String(count).padStart(2, '0') +
      '/' +
      file;
    if (file && existsSync('public' + staged)) {
      const button = page.locator('.runit-button');
      const media = await button.getAttribute('data-run-src');
      expect(media).toBe(staged);
      await button.click();
      await expect(page.locator('run-panel dialog')).toBeVisible();
      await expect(page.locator('run-panel emu198x-player')).toHaveAttribute(
        'src',
        media!,
      );
    }
  });
}
