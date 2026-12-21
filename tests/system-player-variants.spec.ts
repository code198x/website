import { expect, test } from '@playwright/test';

const systems = [
  { route: 'tandy-coco', family: 'tandy-coco', variant: 'coco1', model: 'Tandy Color Computer (NTSC)' },
  { route: 'dragon-32', family: 'dragon', variant: 'dragon32', model: 'Dragon 32 (PAL)' },
];

for (const { route, family, variant, model } of systems) {
  test(`${route} opens the listed machine @built`, async ({ page }) => {
    await page.addInitScript(() => {
      customElements.define('emu198x-player', class extends HTMLElement {});
    });
    await page.goto(`/systems/${route}/`);
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-system', family);
    await expect(stage).toHaveAttribute('data-variant', variant);
    await expect(stage.locator('.stage-facts dd').last()).toHaveText(model);

    const launcher = page.locator('.system-launcher .system-play');
    if (await launcher.count()) {
      await expect(launcher).toHaveAttribute('data-run-system', family);
      await expect(launcher).toHaveAttribute('data-run-variant', variant);
      await expect(launcher).toHaveAttribute('data-run-model', model);
    }
    await stage.getByRole('button', { name: /Play the/ }).click();
    const player = stage.locator('emu198x-player');
    await expect(player).toHaveAttribute('system', family);
    await expect(player).toHaveAttribute('variant', variant);
  });
}
