import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const preview = '/catalogue/pixel-editor/';
const jar = (page: Page) => page.locator('pixel-editor').first();
const blank = (page: Page) => page.locator('pixel-editor').nth(1);

/** One pixel of a layer, as RGBA, read through the element's own API. */
const pixel = (editor: ReturnType<typeof jar>, layer: 'art' | 'mask', x: number, y: number) =>
  editor.evaluate(async (element: any, [layer, x, y]) => {
    await element.ready;
    const art = layer === 'art' ? element.art() : element.mask();
    const at = (y * art.width + x) * 4;
    return Array.from(art.rgba.slice(at, at + 4));
  }, [layer, x, y] as const);

const layerBytes = (editor: ReturnType<typeof jar>, layer: 'art' | 'mask') =>
  editor.evaluate(async (element: any, layer) => {
    await element.ready;
    return Array.from((layer === 'art' ? element.art() : element.mask()).rgba as Uint8Array);
  }, layer);

test('the keyboard moves, picks colours, draws and undoes', async ({ page }) => {
  await page.goto(preview);
  const editor = blank(page);
  const canvas = editor.getByRole('application', { name: 'A blank sprite' });
  const status = editor.locator('.pixel-editor-status');
  await expect(status).toContainText('Column 0, row 0');

  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(status).toHaveText('Column 1, row 1 in cell 0,0: 0, black.');

  await page.keyboard.press('Digit2');
  await expect(editor.getByRole('radio', { name: '2, red' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Space');
  expect(await pixel(editor, 'art', 1, 1)).toEqual([194, 0, 0, 255]);
  await expect(status).toHaveText('Column 1, row 1 in cell 0,0: 2, red.');

  // Shift with a digit picks the bright colour; Shift with an arrow draws as it moves.
  await page.keyboard.press('Shift+Digit6');
  await expect(editor.getByRole('radio', { name: '14, bright yellow' })).toHaveAttribute('aria-checked', 'true');
  for (let i = 0; i < 8; i++) await page.keyboard.press('Shift+ArrowRight');
  await expect(status).toHaveText('Column 9, row 1 in cell 1,0: 14, bright yellow.');
  expect(await pixel(editor, 'art', 9, 1)).toEqual([255, 255, 0, 255]);

  await page.keyboard.press('ControlOrMeta+z');
  expect(await pixel(editor, 'art', 9, 1)).toEqual([0, 0, 0, 255]);
  expect(await pixel(editor, 'art', 8, 1)).toEqual([255, 255, 0, 255]);
  // Nine strokes in all: the red pixel and eight yellow ones, one already undone.
  for (let i = 0; i < 8; i++) await editor.getByRole('button', { name: 'Undo' }).click();
  await expect(editor.getByRole('button', { name: 'Undo' })).toBeDisabled();
  expect(new Set(await layerBytes(editor, 'art'))).toEqual(new Set([0, 255]));
});

test('a pointer drag draws one undoable stroke', async ({ page }) => {
  await page.goto(preview);
  const editor = blank(page);
  await editor.evaluate((element: any) => element.ready);
  await editor.locator('canvas').scrollIntoViewIfNeeded();
  const box = (await editor.locator('canvas').boundingBox())!;
  const cell = box.width / 16;
  await page.mouse.move(box.x + cell * 0.5, box.y + cell * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + cell * 3.5, box.y + cell * 0.5, { steps: 6 });
  await page.mouse.up();
  for (const x of [0, 1, 2, 3]) expect(await pixel(editor, 'art', x, 0)).toEqual([194, 194, 194, 255]);
  await editor.getByRole('button', { name: 'Undo' }).click();
  for (const x of [0, 1, 2, 3]) expect(await pixel(editor, 'art', x, 0)).toEqual([0, 0, 0, 255]);
  await expect(editor.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('export then import gives back the same pixels, and a wrong size is refused', async ({ page }) => {
  await page.goto(preview);
  const editor = jar(page);
  const original = await layerBytes(editor, 'art');

  const download = page.waitForEvent('download');
  await editor.getByRole('button', { name: 'Export PNG' }).click();
  const file = await (await download).path();
  expect((await download).suggestedFilename()).toBe('jar.png');

  // Spoil the art, then bring the exported file back.
  await editor.locator('canvas').focus();
  await page.keyboard.press('Digit2');
  await page.keyboard.press('Space');
  expect(await layerBytes(editor, 'art')).not.toEqual(original);
  await editor.locator('.pixel-editor-file').setInputFiles(file);
  await expect(editor.locator('.pixel-editor-status')).toContainText('Imported');
  expect(await layerBytes(editor, 'art')).toEqual(original);

  // The blank editor is 16 × 8; the jar is 16 × 16.
  const other = blank(page);
  const before = await layerBytes(other, 'art');
  await other.locator('.pixel-editor-file').setInputFiles(file);
  await expect(other.locator('.pixel-editor-status')).toHaveText(
    'That PNG is 16 × 16 pixels; this sprite is 16 × 8. Nothing was changed.');
  expect(await layerBytes(other, 'art')).toEqual(before);
});

test('the mask layer draws only black or white and exports on its own', async ({ page }) => {
  await page.goto(preview);
  const editor = jar(page);
  await editor.evaluate((element: any) => element.ready);
  await editor.getByRole('button', { name: 'Mask' }).click();
  await expect(editor.getByRole('button', { name: 'Mask' })).toHaveAttribute('aria-pressed', 'true');
  // Only the layer buttons are pressed or not; the palette beside them isn't a button.
  await expect(editor.getByRole('radiogroup')).not.toHaveAttribute('aria-pressed');
  await expect(editor.getByRole('radio')).toHaveCount(2);
  await expect(editor.getByRole('radio', { name: '0, black: covers' })).toHaveAttribute('aria-checked', 'true');

  const art = await layerBytes(editor, 'art');
  await editor.locator('canvas').focus();
  // Black covers by default; 7 picks white, and Shift+7 (bright white) picks the same swatch.
  await page.keyboard.press('Space');
  expect(await pixel(editor, 'mask', 0, 0)).toEqual([0, 0, 0, 255]);
  await page.keyboard.press('Digit7');
  await page.keyboard.press('Space');
  expect(await pixel(editor, 'mask', 0, 0)).toEqual([194, 194, 194, 255]);
  await page.keyboard.press('Digit0');
  await page.keyboard.press('Shift+Digit7');
  await expect(editor.getByRole('radio', { name: '7, white: shows' })).toHaveAttribute('aria-checked', 'true');
  // Digits outside the mask's two colours do nothing.
  await page.keyboard.press('Digit2');
  await expect(editor.getByRole('radio', { name: '7, white: shows' })).toHaveAttribute('aria-checked', 'true');
  expect(await layerBytes(editor, 'art')).toEqual(art);

  const download = page.waitForEvent('download');
  await editor.getByRole('button', { name: 'Export PNG' }).click();
  expect((await download).suggestedFilename()).toBe('jar-mask.png');
});

test('the preview has no serious accessibility findings', async ({ page }) => {
  await page.goto(preview);
  await jar(page).evaluate((element: any) => element.ready);
  const results = await new AxeBuilder({ page }).include('pixel-editor')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
