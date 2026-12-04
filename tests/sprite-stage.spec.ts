import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const preview = '/catalogue/course-stage/';
const stage = (page: Page, id: string) => page.locator(`.sprite-stage[data-stage="${id}"]`);
const verdict = (page: Page, id: string) => stage(page, id).locator('.sprite-stage-verdict');
const progress = (page: Page, id: string) => stage(page, id).locator('.sprite-stage-progress');

/** Draws the flag's bytes into stage 1's editor in the given RGBA ink, through the editor's own API. */
const drawFlag = (page: Page, ink: number[]) => stage(page, 'pixels-and-bytes').locator('pixel-editor').evaluate(async (editor: any, ink) => {
  await editor.ready;
  const bytes = [0x30, 0x3c, 0x3f, 0x3c, 0x30, 0x20, 0x20, 0x70];
  const rgba = new Uint8Array(8 * 8 * 4);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    rgba.set((bytes[y] >> (7 - x)) & 1 ? ink : [0, 0, 0, 255], (y * 8 + x) * 4);
  }
  editor.load({ art: { width: 8, height: 8, rgba } });
}, ink);

test('a sprite stage fails the start, passes a right drawing and remembers the pass', async ({ page }) => {
  await page.goto(preview);
  const check = stage(page, 'pixels-and-bytes').getByRole('button', { name: 'Check my sprite' });
  await expect(check).toBeEnabled();
  await check.click();
  await expect(verdict(page, 'pixels-and-bytes')).toHaveText(
    'Not yet: Row 0 is 00000000 but the byte says 00110000. Each 1 is an ink pixel and each 0 paper, with the leftmost pixel first.');

  // Bright cyan: not the "Show me" answer's white, so it is the learner's own.
  await drawFlag(page, [0, 255, 255, 255]);
  await check.click();
  await expect(verdict(page, 'pixels-and-bytes')).toContainText('Passed: Every row of your drawing is its byte');
  await expect(stage(page, 'pixels-and-bytes').locator('.sprite-stage-result')).toHaveAttribute('data-outcome', 'passed');

  await page.reload();
  await expect(progress(page, 'pixels-and-bytes')).toHaveText('You passed this stage on an earlier visit. That still counts, whatever you try now.');
});

test('"Show me" loads the answer, which works but does not pass the stage', async ({ page }) => {
  await page.goto(preview);
  const house = stage(page, 'the-colour-rule');
  await house.getByRole('button', { name: 'Show me' }).click();
  await expect(house.locator('.sprite-stage-answer')).toBeVisible();
  await expect(progress(page, 'the-colour-rule')).toHaveText('You looked at the answer. Change it or draw your own, then check it to pass.');
  await house.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'the-colour-rule')).toHaveText(/^That's the answer from "Show me", and it works: Every cell keeps to one ink and one paper/);

  // One pixel changed makes it the learner's own.
  await house.locator('canvas').focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Digit0');
  await page.keyboard.press('Space');
  await house.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'the-colour-rule')).toContainText('Passed:');
});

test('a mask stage opens on the mask and names the gap in it', async ({ page }) => {
  await page.goto(preview);
  const mushroom = stage(page, 'what-shows-through');
  await expect(mushroom.getByRole('button', { name: 'Mask' })).toHaveAttribute('aria-pressed', 'true');
  await mushroom.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'what-shows-through')).toContainText(/Not yet: In cell 0,0, \d+ sprite pixels have white in the mask/);
});

test('a stage about outside art offers it as a PNG of the right size', async ({ page }) => {
  await page.goto(preview);
  const link = stage(page, 'bringing-art-in').getByRole('link', { name: 'Download the starting PNG' });
  await expect(link).toHaveAttribute('href', /^blob:/);
  const download = page.waitForEvent('download');
  await link.click();
  expect((await download).suggestedFilename()).toBe('tomato.png');
  const header = await (await download).createReadStream().then(async (stream) => {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks);
  });
  // The IHDR chunk's width and height.
  expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual([16, 16]);
});

test('skipping records the stage as skipped', async ({ page }) => {
  await page.goto(preview);
  await stage(page, 'drawing-within-the-limit').getByRole('button', { name: 'Skip this stage' }).click();
  await expect(progress(page, 'drawing-within-the-limit')).toHaveText('Skipped. You can come back to this stage at any time.');
});

test('the sprite stages have no serious accessibility findings', async ({ page }) => {
  await page.goto(preview);
  await stage(page, 'what-shows-through').locator('pixel-editor').evaluate((editor: any) => editor.ready);
  const results = await new AxeBuilder({ page }).include('.sprite-stage')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
