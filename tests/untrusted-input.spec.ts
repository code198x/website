import { test, expect } from '@playwright/test';

/**
 * What a reader types or uploads cannot freeze or break the page: the tools
 * that read it run off the page's thread, are replaced when they run away,
 * and refuse oversized input before decoding it.
 */

// Nested repeats: about 10 million lines, gigabytes of memory in the assembler.
const runaway = '  org 32768\nstart:\n  rept 10000\n  rept 10000\n  nop\n  endm\n  endm\n  end start\n';

test('a source that makes the assembler run away cannot freeze the page, and the editor still works after', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/systems/sinclair-zx-spectrum/assembly/meet-assembly/unit-01/');
  const source = page.locator('.sandbox-source');
  const original = await source.inputValue();
  await page.locator('.source-drawer summary').click();
  await source.fill(runaway);
  // Record the longest gap between frames for as long as the assembler works.
  await page.evaluate(() => {
    const record = window as unknown as { longestFrameGap: number };
    record.longestFrameGap = 0;
    let last = performance.now();
    const frame = (now: number) => {
      record.longestFrameGap = Math.max(record.longestFrameGap, now - last);
      last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await page.locator('.sandbox-run').click();

  // The assembler either reports its own limit or is stopped for taking too long.
  await expect(page.locator('.sandbox').first()).toContainText(
    /took too long|stopped unexpectedly|does a repeat never end/, { timeout: 45_000 });

  // The page kept drawing frames throughout.
  const gap = await page.evaluate(() => (window as unknown as { longestFrameGap: number }).longestFrameGap);
  expect(gap, `the page stopped drawing for ${Math.round(gap)} ms`).toBeLessThan(1000);

  // A fresh worker assembles the original program.
  await source.fill(original);
  await page.locator('.sandbox-run').click();
  await expect(page.locator('.sandbox-status')).toContainText('Running', { timeout: 30_000 });
});

/** The first bytes of a PNG claiming the given size: signature and IHDR header. */
function pngHeader(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 'latin1');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

test('a PNG that claims to be enormous is refused from its header, without decoding it', async ({ page }) => {
  await page.goto('/catalogue/pixel-editor/');
  const editor = page.locator('pixel-editor').first();
  await expect(editor.locator('.pixel-editor-status')).not.toContainText('Loading', { timeout: 30_000 });
  await editor.locator('.pixel-editor-file').setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: pngHeader(100_000, 100_000) });
  await expect(editor.locator('.pixel-editor-status')).toContainText('That PNG is 100000 × 100000 pixels; this sprite is 16 × 16. Nothing was changed.');
});

test('a malformed saved progress record does not break the page', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('code198x-progress', 'null'));
  await page.goto('/systems/sinclair-zx-spectrum/assembly/meet-assembly/unit-01/');
  await expect(page.locator('main')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});
