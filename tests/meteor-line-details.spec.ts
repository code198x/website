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
