import { expect, test } from '@playwright/test';

// The steps of /try/spectrum-basic/, in the order the page gives them.
const running = { timeout: 30_000 };

test('the first BASIC session runs, changes, names a mistake by its line and reorders', async ({ page }) => {
  await page.goto('/try/spectrum-basic/');
  const code = page.locator('.listing-editor textarea');
  const screen = page.locator('.machine-transcript pre');
  const back = page.locator('dialog.lesson-machine .edit-basic');
  await expect(page.locator('.listing-run')).toBeEnabled(running);

  await page.locator('.listing-run').click();
  await expect(screen).toContainText(/Welcome\s+to you\s+from the Spectrum/, running);
  await back.click();

  const changed = (await code.inputValue()).replace('Welcome', 'Hello Ada');
  await code.fill(changed);
  await page.locator('.listing-run').click();
  await expect(screen).toContainText(/Hello Ada\s+to you\s+from the Spectrum/, running);
  await back.click();

  // "Look at the line it names": the BASIC line, not the row of the text.
  await code.fill(changed.replace('"to you"', '"to you'));
  await page.locator('.listing-run').click();
  await expect(page.locator('.listing-error')).toHaveText('Line 15: missing closing quotation mark', running);
  await expect(code).toBeFocused();

  await code.fill(changed.replace('15 PRINT', '25 PRINT'));
  await page.locator('.listing-run').click();
  await expect(page.locator('.listing-error')).toBeHidden();
  await expect(screen).toContainText(/Hello Ada\s+from the Spectrum\s+to you/, running);
});
