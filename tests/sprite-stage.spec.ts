import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const preview = '/catalogue/course-stage/';
const stage = (page: Page, id: string) => page.locator(`.sprite-stage[data-stage="${id}"]`);
const verdict = (page: Page, id: string) => stage(page, id).locator('.sprite-stage-verdict');
const progress = (page: Page, id: string) => stage(page, id).locator('.sprite-stage-progress');

/** Draws the flag's bytes into stage 1's editor in the given RGBA ink, through the editor's own API. */
const drawFlag = (page: Page, ink: number[]) => stage(page, 'pixels-and-bytes').locator('pixel-editor').evaluate(async (editor: any, ink) => {
  await editor.ready;
  const bytes = [0x30, 0x3c, 0x3f, 0x3c, 0x30, 0x20, 0x20, 0x70];
  const rgba = new Uint8Array(8 * 8 * 4);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    rgba.set((bytes[y] >> (7 - x)) & 1 ? ink : [0, 0, 0, 255], (y * 8 + x) * 4);
  }
  editor.load({ art: { width: 8, height: 8, rgba } });
}, ink);

const drawFittedMask = (machine: ReturnType<typeof stage>) => machine.locator('pixel-editor').evaluate(async (editor: any) => {
  await editor.ready;
  const art = editor.art();
  const mask = new Uint8Array(art.rgba.length);
  for (let i = 0; i < art.rgba.length; i += 4) {
    const paper = art.rgba[i] + art.rgba[i + 1] + art.rgba[i + 2] === 0;
    mask.set(paper ? [194, 194, 194, 255] : [0, 0, 0, 255], i);
  }
  editor.load({ mask: { width: art.width, height: art.height, rgba: mask } });
});

test('a sprite stage fails the start, passes a right drawing and remembers the pass', async ({ page }) => {
  await page.goto(preview);
  const check = stage(page, 'pixels-and-bytes').getByRole('button', { name: 'Check my sprite' });
  await expect(check).toBeEnabled();
  await check.click();
  await expect(verdict(page, 'pixels-and-bytes')).toHaveText(
    'Not yet: Row 0 is 00000000 but the byte says 00110000. Each 1 is an ink pixel and each 0 paper, with the leftmost pixel first.');

  // Bright cyan: not the "Show me" answer's white, so it is the learner's own.
  await drawFlag(page, [0, 255, 255, 255]);
  await check.click();
  await expect(verdict(page, 'pixels-and-bytes')).toContainText('Passed: Every row of your drawing is its byte');
  await expect(stage(page, 'pixels-and-bytes').locator('.sprite-stage-result')).toHaveAttribute('data-outcome', 'passed');

  await page.reload();
  await expect(progress(page, 'pixels-and-bytes')).toHaveText('You passed this stage on an earlier visit. That still counts, whatever you try now.');
});

test('"Show me" loads the answer, which works but does not pass the stage', async ({ page }) => {
  await page.goto(preview);
  const house = stage(page, 'the-colour-rule');
  await house.getByRole('button', { name: 'Show me' }).click();
  await expect(house.locator('.sprite-stage-answer')).toBeVisible();
  await expect(progress(page, 'the-colour-rule')).toHaveText('You looked at the answer. Change it or draw your own, then check it to pass.');
  await house.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'the-colour-rule')).toHaveText(/^That's the answer from "Show me", and it works: Every cell keeps to one ink and one paper/);

  // One pixel changed makes it the learner's own.
  await house.locator('canvas').focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Digit0');
  await page.keyboard.press('Space');
  await house.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'the-colour-rule')).toContainText('Passed:');
});

test('a mask stage opens on the mask and names the gap in it', async ({ page }) => {
  await page.goto(preview);
  const mushroom = stage(page, 'what-shows-through');
  await expect(mushroom.getByRole('button', { name: 'Mask' })).toHaveAttribute('aria-pressed', 'true');
  await mushroom.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'what-shows-through')).toContainText(/Not yet: In cell 0,0, \d+ sprite pixels have white in the mask/);
});

test('a stage about outside art offers it as a PNG of the right size', async ({ page }) => {
  await page.goto(preview);
  const link = stage(page, 'bringing-art-in').getByRole('link', { name: 'Download the starting PNG' });
  await expect(link).toHaveAttribute('href', /^blob:/);
  const download = page.waitForEvent('download');
  await link.click();
  expect((await download).suggestedFilename()).toBe('tomato.png');
  const header = await (await download).createReadStream().then(async (stream) => {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks);
  });
  // The IHDR chunk's width and height.
  expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual([16, 16]);
});

test('a stage on the machine shows the Spectrum\'s screen and passes once the mask is fixed', async ({ page }) => {
  await page.goto(preview);
  const machine = stage(page, 'on-the-machine');
  const screen = machine.locator('.sprite-stage-screen');
  await expect(screen).toBeHidden();
  await machine.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'on-the-machine')).toContainText('Not yet: The stripes are gone from the whole sprite, so it sits in a black box.', { timeout: 30_000 });
  await expect(screen).toBeVisible();
  // The box: the sprite's area, at column 15, row 11, has no stripes left. Read through the canvas.
  const lit = (x: number, y: number) => screen.evaluate((canvas: HTMLCanvasElement, [x, y]) => {
    // Emu198x's 352 × 296 frame has 48 pixels of border to the left of and above the picture.
    const [r, g, b] = canvas.getContext('2d')!.getImageData(48 + x, 48 + y, 1, 1).data;
    return r + g + b > 300;
  }, [x, y] as const);
  expect(await lit(120, 88)).toBe(false);
  expect(await lit(100, 88)).toBe(true);

  // A mask of the mushroom's shape: the learner's own, drawn through the editor.
  await drawFittedMask(machine);
  await machine.getByRole('button', { name: 'Check my sprite' }).click();
  await expect(verdict(page, 'on-the-machine')).toContainText(/(Passed|That's the answer from "Show me", and it works): The sprite is on the Spectrum/, { timeout: 30_000 });
  // A stripe row beside the cap now shows inside the sprite's area.
  expect(await lit(120, 88)).toBe(true);
});

test('editing only the mask during a Spectrum check does not pass the stage', async ({ page }) => {
  await page.addInitScript(() => {
    // Hold the first art request until the edit. The actual Spectrum worker still checks it.
    const postMessage = Worker.prototype.postMessage;
    let held = false;
    Worker.prototype.postMessage = function (message: unknown, ...options: unknown[]) {
      const send = () => Reflect.apply(postMessage, this, [message, ...options]);
      if (!held && message && typeof message === 'object' && 'art' in message) {
        held = true;
        document.addEventListener('sprite-test-release', send, { once: true });
      } else {
        send();
      }
    };
  });
  await page.goto(preview);
  const machine = stage(page, 'on-the-machine');
  const check = machine.getByRole('button', { name: 'Check my sprite' });
  await machine.getByRole('button', { name: 'Show me' }).click();
  await expect(machine).toHaveAttribute('data-state', 'shown');
  await check.click();
  await expect(verdict(page, 'on-the-machine')).toHaveText('Checking…');
  await drawFittedMask(machine);
  await page.evaluate(() => { document.dispatchEvent(new Event('sprite-test-release')); });
  await expect(verdict(page, 'on-the-machine')).toHaveText('The sprite changed during the check. Check it again to see the result.', { timeout: 30_000 });
  await expect(machine).toHaveAttribute('data-state', 'shown');
  await expect(machine.locator('.sprite-stage-screen')).toBeHidden();

  await check.click();
  await expect(verdict(page, 'on-the-machine')).toContainText('Passed: The sprite is on the Spectrum', { timeout: 30_000 });
  await expect(machine).toHaveAttribute('data-state', 'passed');
  await expect(machine.locator('.sprite-stage-screen')).toBeVisible();
});

test('skipping records the stage as skipped', async ({ page }) => {
  await page.goto(preview);
  await stage(page, 'drawing-within-the-limit').getByRole('button', { name: 'Skip this stage' }).click();
  await expect(progress(page, 'drawing-within-the-limit')).toHaveText('Skipped. You can come back to this stage at any time.');
});

test('the sprite stages have no serious accessibility findings', async ({ page }) => {
  await page.goto(preview);
  await stage(page, 'what-shows-through').locator('pixel-editor').evaluate((editor: any) => editor.ready);
  const results = await new AxeBuilder({ page }).include('.sprite-stage')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
});
