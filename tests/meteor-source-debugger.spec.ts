import { expect, test } from '@playwright/test';

test('step and replay the running Meteor Storm collision check, then invalidate an edited build', async ({ page }, testInfo) => {
  await page.goto('/systems/sinclair-zx-spectrum/assembly/meteor-storm/#build');
  await page.getByText('Investigate a collision', { exact: true }).click();
  const debuggerPanel = page.getByLabel('Collision debugger');
  const stop = debuggerPanel.getByRole('button', { name: 'Stop at collision check' });
  const step = debuggerPanel.getByRole('button', { name: 'Step source line' });
  const rewind = debuggerPanel.getByRole('button', { name: 'Rewind and stop again' });
  const resume = debuggerPanel.getByRole('button', { name: 'Resume' });
  const state = debuggerPanel.getByRole('status');
  await expect(stop).toBeDisabled();
  await expect(rewind).toBeDisabled();

  await page.locator('.sandbox-run').click();
  await expect(state).toHaveText('Launch the game and stop at the collision check.');
  await expect(stop).toBeEnabled();
  await expect(rewind).toBeDisabled();

  const phase = page.locator('[data-value="phase"]');
  await expect(phase).toHaveText('0');
  await page.getByRole('button', { name: /Space · Launch/ }).press('Space', { delay: 150 });
  await expect(phase).toHaveText('1');

  await stop.click();
  await expect(state).toContainText(/meteor-storm\.asm:\d+ · PC \$[0-9A-F]{4}\s+cp 16/i);
  await expect(state).toContainText(/Ship X \d+ · Y 160/);
  await expect(state).toContainText(/(?:Meteor|Star) X \d+ · Y \d+/);
  const before = await state.innerText();
  const distance = Number(before.match(/A (\d+) · Carry/)?.[1]);
  expect(distance).toBeGreaterThanOrEqual(0);

  await step.click();
  await expect(state).toContainText(/jp nc,advance_meteors_skip/);
  await expect(state).toContainText(`A ${distance} · Carry ${Number(distance < 16)}`);
  const after = await state.innerText();

  if (testInfo.project.use.hasTouch) await rewind.tap();
  else {
    await rewind.focus();
    await rewind.press('Enter');
  }
  await expect(state).toHaveText(before);
  await step.click();
  await expect(state).toHaveText(after);

  await page.locator('.sandbox-source').evaluate((field: HTMLTextAreaElement) => {
    field.setRangeText('; draft\n', 0, 0);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  await expect(state).toContainText('The draft has changed');
  await expect(stop).toBeDisabled();
  await expect(step).toBeDisabled();
  await expect(rewind).toBeDisabled();
  await resume.click();
  await expect(state).toHaveText('Running again.');
});

test('compare the same Meteor Storm inputs after widening the collision rule', async ({ page }, testInfo) => {
  await page.goto('/systems/sinclair-zx-spectrum/assembly/meteor-storm/#build');
  await page.getByText('Compare a collision rule edit', { exact: true }).click();
  const panel = page.getByLabel('Compare a collision rule edit');
  const compare = panel.getByRole('button', { name: 'Compare original and draft' });
  const state = panel.getByRole('status');
  await compare.click();
  await expect(state).toContainText('Change CP 16 under advance_meteors_absolute to CP 18');

  await page.getByText('Source · view and edit', { exact: true }).click();
  const editor = page.locator('.sandbox-source');
  const original = await editor.inputValue();
  const draft = original.replace(/(advance_meteors_absolute:\s+cp )16\b/i, (_, instruction: string) => instruction + '18');
  expect(draft).not.toBe(original);
  await editor.fill(draft);
  if (testInfo.project.use.hasTouch) await compare.tap();
  else await compare.press('Enter');

  await expect(state).toContainText('Both runs · Ship X 196 · Meteor X 213, Y 156 · A 17');
  await expect(state).toContainText('Original · CP 16 · Carry 0 · Miss · Hull 1');
  await expect(state).toContainText('Draft · CP 18 · Carry 1 · Hit · Hull 0');
  await editor.fill(original);
  await expect(state).toHaveText('The draft changed. Compare to test this version.');
});
