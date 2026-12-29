import { expect, test } from '@playwright/test';

test('inspect instruction and companion data on the latest assembled lines @built', async ({ page }) => {
  await page.goto('/systems/sinclair-zx-spectrum/assembly/meteor-storm/#build');
  const sandbox = page.locator('.sandbox');
  const source = sandbox.locator('.sandbox-source');
  const panel = sandbox.getByRole('region', { name: 'Source line details' });
  await expect(panel).toBeHidden();
  await source.locator('xpath=ancestor::details').evaluate((drawer: HTMLDetailsElement) => { drawer.open = true; });
  await expect(source).toBeEditable();
  await source.evaluate((field: HTMLTextAreaElement) => {
    field.focus();
    const offset = field.value.indexOf(' call z,attract_step');
    if (offset < 0) throw new Error('The checkpoint needs its conditional call.');
    field.setSelectionRange(offset + 2, offset + 2);
  });

  const details = sandbox.getByRole('button', { name: 'Details for selected line', exact: true });
  await details.focus();
  await details.press('Enter');
  await expect(panel.getByRole('heading')).toBeFocused();
  await expect(panel).toContainText('Check assembly to see');
  await sandbox.getByRole('button', { name: 'Check assembly' }).click();
  await expect(panel).toContainText(/\$[0-9A-F]{4}\s+CC [0-9A-F]{2} [0-9A-F]{2}/);
  await expect(panel).toContainText('10–17 T-states');
  await expect(panel).toContainText('contention can add wait states');
  await expect(panel).toContainText('CALL [condition,] address');
  await expect(panel.getByRole('link', { name: /Z80 CPU User Manual/ })).toHaveAttribute('href', /zilog\.com/);

  await sandbox.locator('.sandbox-companions summary').click();
  await sandbox.locator('.sandbox-companion').evaluate((field: HTMLTextAreaElement) => {
    const offset = field.value.indexOf(' defb ');
    if (offset < 0) throw new Error('The companion needs an emitted data row.');
    field.setSelectionRange(offset, offset);
  });
  await sandbox.getByRole('button', { name: 'Details for selected line in assets.inc' }).click();
  await expect(panel.getByRole('heading')).toHaveText(/^assets\.inc, line /);
  await expect(panel).toContainText('CPU timing unavailable');
  expect(await panel.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);

  await source.evaluate((field: HTMLTextAreaElement) => {
    field.setRangeText('; draft\n', 0, 0);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  await expect(panel).toContainText('Check assembly to see');
  await sandbox.getByRole('checkbox', { name: 'Live assembly' }).check();
  await source.evaluate((field: HTMLTextAreaElement) => {
    field.setRangeText('; live\n', 0, 0);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  await expect(panel).toContainText('CPU timing unavailable');
  await expect(sandbox.getByRole('status').filter({ hasText: /Running —/ })).toBeVisible();
});

test('explain an undefined call and retain the assembler error when live assembly is on @built', async ({ page }) => {
  await page.goto('/systems/sinclair-zx-spectrum/assembly/meteor-storm/#build');
  const source = page.locator('.sandbox-source');
  await source.locator('xpath=ancestor::details').evaluate((drawer: HTMLDetailsElement) => { drawer.open = true; });
  await expect(source).toBeEditable();
  const check = page.getByRole('button', { name: 'Check assembly' });
  const buildBox = page.locator('.sandbox-message--build');
  const raw = buildBox.locator('.sandbox-diagnostics');
  await check.click();
  await expect(page.locator('.sandbox-status')).toContainText('Assembly passed');

  await source.evaluate((field: HTMLTextAreaElement) => {
    const start = field.value.indexOf(' call clear\n') + ' call '.length;
    field.setRangeText('clearr', start, start + 'clear'.length);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  await check.click();
  await expect(raw).toHaveText("meteor-storm.asm, line 51: Symbol 'clearr' is undefined");
  await expect(buildBox).toContainText('The assembler could not find a definition');
  await expect(buildBox).toContainText('A nearby label in your source is clear.');

  await page.getByRole('checkbox', { name: 'Live assembly' }).check();
  await source.evaluate((field: HTMLTextAreaElement) => {
    const start = field.value.indexOf(' call clearr\n') + ' call '.length;
    field.setRangeText('clear', start, start + 'clearr'.length);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  await expect(page.locator('.sandbox-status')).toContainText('Running');
  await expect(buildBox).toBeHidden();
  const assets = page.locator('.sandbox-companion');
  await page.locator('.sandbox-companions summary').click();
  await assets.evaluate((field: HTMLTextAreaElement) => {
    field.setRangeText(' call absent_label\n', 0, 0);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  await expect(raw).toHaveText("assets.inc, line 1: Symbol 'absent_label' is undefined");
  await expect(buildBox).toContainText('The assembler could not find a definition');
  await expect(buildBox).not.toContainText('A nearby label');
  await page.getByRole('button', { name: 'Edit assets.inc, line 1' }).click();
  await expect(assets).toBeFocused();
});
