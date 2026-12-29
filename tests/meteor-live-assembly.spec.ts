import { expect, test, type Locator, type Page } from '@playwright/test';

const lesson = '/systems/sinclair-zx-spectrum/assembly/meteor-storm/';
const heldSource = '; hold this build for the test';

type BuildProbe = {
  requests: number;
  installs: number;
  runningSource: string | null;
  runningAssets: string | null;
  held: boolean;
  release: () => void;
  editedAt: number;
  latency: number;
};

declare global {
  interface Window {
    meteorBuildProbe: BuildProbe;
  }
}

const probe = (page: Page) => page.evaluate(() => {
  const { release, ...snapshot } = window.meteorBuildProbe;
  return snapshot;
});

async function editRange(editor: Locator, text: string, start: number, end = start) {
  await editor.evaluate((field: HTMLTextAreaElement, edit) => {
    field.focus();
    field.setRangeText(edit.text, edit.start, edit.end, 'end');
    field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: edit.text }));
  }, { text, start, end });
}

async function openEditor(page: Page) {
  await page.addInitScript(marker => {
    const readings: BuildProbe = {
      requests: 0, installs: 0, runningSource: null, runningAssets: null,
      held: false, release: () => {}, editedAt: 0, latency: 0,
    };
    window.meteorBuildProbe = readings;
    document.addEventListener('sandbox:debug-reset', () => {
      readings.installs++;
      readings.latency = performance.now() - readings.editedAt;
    });
    document.addEventListener('sandbox:memory', event => {
      const { source, files } = (event as CustomEvent).detail;
      readings.runningSource = source;
      readings.runningAssets = files['assets.inc'];
    });
    document.addEventListener('input', event => {
      if ((event.target as HTMLElement).matches('.sandbox-source, .sandbox-companion')) {
        readings.editedAt = performance.now();
      }
    }, true);

    // Let real WASM do every build. Delay delivery of just the marked reply.
    const BrowserWorker = window.Worker;
    window.Worker = class extends BrowserWorker {
      private heldId: number | undefined;
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener('message', event => {
          if (this.heldId === undefined || event.data.id !== this.heldId) return;
          event.stopImmediatePropagation();
          readings.held = true;
          readings.release = () => {
            this.heldId = undefined;
            readings.held = false;
            this.dispatchEvent(new MessageEvent('message', { data: event.data }));
          };
        });
      }
      postMessage(message: { kind?: string; id: number; source?: string }) {
        if (message.kind === 'assemble') {
          readings.requests++;
          if (message.source?.includes(marker)) this.heldId = message.id;
        }
        super.postMessage(message);
      }
    };
  }, heldSource);
  await page.goto(lesson + '#build');
  const source = page.locator('.sandbox-source');
  await source.locator('xpath=ancestor::details').evaluate((drawer: HTMLDetailsElement) => { drawer.open = true; });
  await expect(source).toBeEditable();
  return {
    source,
    status: page.locator('.sandbox-status'),
    live: page.getByRole('checkbox', { name: 'Live assembly' }),
    run: page.getByRole('button', { name: 'Assemble and run', exact: true }),
  };
}

test('manual and check modes keep the draft separate from the machine and published game', async ({ page }) => {
  const { source, status, live, run } = await openEditor(page);
  const original = await source.inputValue();
  const draft = original + '\n; saved flight experiment\n';
  await expect(live).not.toBeChecked();
  await source.fill(draft);
  await expect(status).toContainText('Draft changed');
  expect((await probe(page)).requests).toBe(0);

  await page.getByRole('button', { name: 'Check assembly', exact: true }).click();
  await expect(status).toContainText('Assembly passed');
  expect((await probe(page)).installs).toBe(0);

  await source.press('Control+Enter');
  await expect(status).toHaveText(/^Running/, { timeout: 20_000 });
  await expect(page.locator('.sandbox-screen')).toBeFocused();
  await expect.poll(async () => (await probe(page)).runningSource).toBe(draft);

  await page.goto('/play/meteor-storm/');
  await expect(page.getByRole('checkbox', { name: 'Live assembly' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => (await probe(page)).runningSource, { timeout: 20_000 }).toBe(original);

  await page.goto(lesson + '#build');
  await expect(live).not.toBeChecked();
  await expect(live).toBeDisabled();
  await page.getByRole('button', { name: 'Restore draft', exact: true }).click();
  await expect(source).toHaveValue(draft);
  await expect(live).toBeEnabled();
  await expect(run).toBeEnabled();
  expect((await probe(page)).installs).toBe(0);
  await page.getByRole('button', { name: 'Revert', exact: true }).click();
  await expect(source).toHaveValue(original);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Restore draft', exact: true })).toBeHidden();
});

// Keep the worker-reply race independent of Vite's full-page reloads when
// another browser test first loads a dependency of the dev server.
test('live edits recover from errors and discard older results without moving focus @built', async ({ page }, info) => {
  test.setTimeout(60_000);
  const { source, status, live, run } = await openEditor(page);
  const original = await source.inputValue();
  await run.click();
  await expect(status).toHaveText(/^Running/, { timeout: 20_000 });
  await expect.poll(async () => (await probe(page)).runningSource).toBe(original);
  await live.check();

  const assets = page.locator('.sandbox-companion[data-filename="assets.inc"]');
  await page.locator('.sandbox-companions summary').click();
  const originalAssets = await assets.inputValue();
  const invalid = ' db missing_live_symbol\n';
  await editRange(assets, invalid, 0);
  await expect(status).toContainText('The screen still shows the last successful build');
  await expect(page.locator('.sandbox-diagnostics')).toContainText('missing_live_symbol');
  await expect(page.getByRole('button', { name: 'Edit assets.inc, line 1' })).toBeVisible();
  expect((await probe(page)).installs).toBe(1);
  expect((await probe(page)).runningAssets).toBe(originalAssets);

  const correction = '; corrected companion\n';
  const fixedAssets = correction + originalAssets;
  await editRange(assets, correction, 0, invalid.length);
  await expect(status).toHaveText(/^Running/);
  await expect(page.locator('.sandbox-message--build')).toBeHidden();
  await expect(assets).toBeFocused();
  await expect.poll(async () => (await probe(page)).runningAssets).toBe(fixedAssets);
  info.annotations.push({
    type: 'warm live build',
    description: `${Math.round((await probe(page)).latency)} ms from companion edit to machine install`,
  });

  const before = await probe(page);
  await editRange(source, '\n' + heldSource, original.length);
  await expect.poll(async () => (await probe(page)).held).toBe(true);
  const newest = original + '\n; latest edit\n';
  await source.evaluate((editor: HTMLTextAreaElement, finalText) => {
    for (const text of [finalText + '; intermediate 1', finalText + '; intermediate 2', finalText]) {
      editor.value = text;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, newest);
  await expect(status).toHaveText(/^Running/);
  await expect(source).toBeFocused();
  await expect.poll(async () => (await probe(page)).runningSource).toBe(newest);
  await page.evaluate(() => window.meteorBuildProbe.release());
  expect(await probe(page)).toMatchObject({
    requests: before.requests + 2, installs: before.installs + 1, runningSource: newest,
  });

  await page.getByRole('button', { name: 'Revert', exact: true }).click();
  await expect(source).toHaveValue(original);
  await expect.poll(async () => (await probe(page)).runningSource).toBe(original);
  await expect.poll(async () => (await probe(page)).runningAssets).toBe(originalAssets);
});
