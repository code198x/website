import { expect, test } from '@playwright/test';

const running = { timeout: 20_000 };

test('a changed greeting is the biggest thing on screen, and running again is one step away', async ({ page }) => {
  await page.goto('/build/');
  const code = page.locator('.listing-editor textarea');
  const run = page.locator('.listing-run');
  const panel = page.locator('dialog.lesson-machine');
  const screen = panel.locator('canvas');
  const transcript = panel.locator('.machine-transcript pre');
  await expect(run).toBeEnabled();
  await code.fill((await code.inputValue()).replace('Welcome', 'Hello Steve'));
  await run.click();
  await expect(transcript).toContainText('Hello Steve', running);
  await expect(panel.locator('.live-machine')).toBeInViewport({ ratio: 1 });
  // The switch for the sound is on screen with the picture.
  await expect(panel.locator('.machine-sound')).toBeInViewport();

  const again = async (from: string, to: string) => code.fill((await code.inputValue()).replace(from, to));
  if (page.viewportSize()!.width >= 1200) {
    // Wide: double size, with the listing beside it. Editing doesn't hide the result.
    expect((await screen.boundingBox())!.width).toBe(704);
    await expect(code).toBeInViewport();
    await again('Hello Steve', 'Goodbye');
    await expect(transcript).toContainText('Hello Steve');
  } else {
    // Phone: the picture is wider than the page less its border, and the way back is under it.
    expect((await screen.boundingBox())!.width).toBeGreaterThan(page.viewportSize()!.width * 1.2);
    await expect(panel.getByRole('button', { name: 'Back to the listing' })).toBeInViewport({ ratio: 1 });
    await panel.getByRole('button', { name: 'Back to the listing' }).click();
    await expect(code).toBeFocused();
    await again('Hello Steve', 'Goodbye');
  }
  await run.click();
  await expect(transcript).toContainText('Goodbye', running);
});

test('closing the Spectrum puts the listing back where it was, with the cursor and the page where they were', async ({ page }) => {
  await page.goto('/build/');
  const code = page.locator('.listing-editor textarea');
  const run = page.locator('.listing-run');
  await expect(run).toBeEnabled();
  await run.scrollIntoViewIfNeeded();
  await code.evaluate((editor: HTMLTextAreaElement) => editor.setSelectionRange(12, 15));
  const at = () => page.evaluate(() => ({ scroll: scrollY, top: Math.round(document.querySelector('.lesson-listing')!.getBoundingClientRect().top) }));
  const before = await at();
  await run.click();
  await expect(page.locator('.machine-status')).toContainText('Running', running);
  await page.getByRole('button', { name: 'Close and return' }).click();
  await expect(page.locator('.doing .basic-playground > .lesson-listing')).toBeVisible();
  expect(await at()).toEqual(before);
  expect(await code.evaluate((editor: HTMLTextAreaElement) => [editor.selectionStart, editor.selectionEnd])).toEqual([12, 15]);
});

test('a mistake is explained beside the listing, without losing the last result', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1200, 'On a phone the listing has the screen to itself.');
  await page.goto('/build/');
  const code = page.locator('.listing-editor textarea');
  await expect(page.locator('.listing-run')).toBeEnabled();
  await page.locator('.listing-run').click();
  await expect(page.locator('.machine-transcript pre')).toContainText('from the Spectrum', running);
  await code.fill('10 PRINT "Hello\nnot a line');
  await page.locator('.listing-run').click();
  await expect(page.locator('.listing-error')).toBeVisible();
  await expect(code).toBeFocused();
  await expect(page.locator('.machine-transcript pre')).toContainText('from the Spectrum');
});
