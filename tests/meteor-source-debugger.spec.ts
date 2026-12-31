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
