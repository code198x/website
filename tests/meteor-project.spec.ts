import { readFile } from 'node:fs/promises';
import { expect, test, type Download, type Page } from '@playwright/test';

const lesson = '/systems/sinclair-zx-spectrum/assembly/meteor-storm/#build';

async function download(page: Page, name: string): Promise<Download> {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name, exact: true }).click();
  return pending;
}

test('reopen a Meteor Storm project in a fresh browser and build the same tape', async ({ page, browser }, testInfo) => {
  await page.goto(lesson);
  await page.getByText('Source · view and edit', { exact: true }).click();
  await page.locator('.sandbox-companions summary').click();
  const source = page.locator('.sandbox-source');
  const assets = page.locator('.sandbox-companion');
  const original = await source.inputValue();
  const edited = original.replace(/(advance_meteors_absolute:\s+cp )16\b/i, (_, instruction: string) => instruction + '18');
  const companion = (await assets.inputValue()) + '\n; a locally edited asset file\n';
  expect(edited).not.toBe(original);
  await source.fill(edited);
  await assets.fill(companion);

  await page.getByText('Open or share Meteor Storm', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Play the published game' })).toHaveAttribute('href', '/play/meteor-storm/');
  const project = await download(page, 'Download editable project');
  const exported = await readFile((await project.path())!);
  const saved = JSON.parse(exported.toString('utf8'));
  expect(saved.draft.source).toBe(edited);
  expect(saved.draft.files['assets.inc']).toBe(companion);
  const tape = await download(page, 'Download tape');
  const expectedTape = await readFile((await tape.path())!);

  const clean = await browser.browserType().launch(testInfo.project.use.launchOptions);
  try {
    const other = await clean.newPage({
      viewport: page.viewportSize()!,
      hasTouch: testInfo.project.use.hasTouch,
      isMobile: testInfo.project.use.isMobile,
    });
    await other.goto(new URL(lesson, page.url()).href);
    await expect(other.locator('.sandbox-source')).toHaveValue(original);
    await other.getByText('Open or share Meteor Storm', { exact: true }).click();
    const picker = other.getByLabel('Choose a local project file');
    const open = other.getByRole('button', { name: 'Open project in this editor' });
    const status = other.locator('.sandbox-project-status');
    const upload = (buffer: Buffer) => picker.setInputFiles({
      name: project.suggestedFilename(), mimeType: 'application/json', buffer,
    });
    await upload(Buffer.from(JSON.stringify({ ...saved, tools: { ...saved.tools, assembler: '0.0.0' } })));
    await expect(status).toContainText('different assembler or emulator version');
    await expect(open).toBeDisabled();
    await upload(Buffer.from(JSON.stringify({ ...saved, draft: { ...saved.draft, files: {} } })));
    await expect(status).toContainText('all its companion files');
    await expect(open).toBeDisabled();

    await upload(exported);
    await expect(status).toContainText('Ready to open');
    await expect(other.locator('.sandbox-source')).toHaveValue(original);
    await open.click();
    await expect(other.locator('.sandbox-source')).toHaveValue(edited);
    await expect(other.locator('.sandbox-companion')).toHaveValue(companion);
    const rebuilt = await download(other, 'Download tape');
    expect(await readFile((await rebuilt.path())!)).toEqual(expectedTape);

    await other.locator('.sandbox-revert').click();
    await expect(other.locator('.sandbox-source')).toHaveValue(original);
    await expect(page.locator('.sandbox-source')).toHaveValue(edited);
  } finally {
    await clean.close();
  }
});
