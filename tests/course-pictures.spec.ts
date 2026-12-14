/**
 * The contents page shows the screen each stage ends on. Those pictures are
 * files, so they go stale when a stage's program or its artwork changes.
 *
 * This runs each stage's finished program in the page's own Spectrum and
 * compares its screen with the saved picture, pixel for pixel. To remake the
 * pictures after a deliberate change:
 *
 *   npm run course:pictures
 *
 * then look at each one before committing it. A stage with a program to
 * change is pictured running its reference answer; a stage without one is
 * pictured from the demonstration on its page.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

const UPDATE = process.env.COURSE_PICTURES === 'update';
// Each course: its address, its folder under src/courses/, and where its pictures live.
const COURSES = [
  { slug: 'pixel-sprites', folder: 'sinclair-zx-spectrum/pixel-sprites' },
];
// The Spectrum's 256 by 192 picture inside the bordered frame the page draws.
const PAPER = { x: 48, y: 52, width: 256, height: 192 };

/** The picture area of a screen on the page, as PNG bytes in base64. */
const capture = (page: Page, selector: string) =>
  page.locator(selector).evaluate((screen: HTMLCanvasElement, paper) => {
    const copy = document.createElement('canvas');
    copy.width = paper.width;
    copy.height = paper.height;
    copy.getContext('2d')!.drawImage(screen, paper.x, paper.y, paper.width, paper.height, 0, 0, paper.width, paper.height);
    return copy.toDataURL('image/png').split(',')[1];
  }, PAPER);

/** How many pixels differ between two PNGs of the same size, counted in the page. */
const difference = (page: Page, one: string, other: string) =>
  page.evaluate(async ([a, b]) => {
    const pixels = async (png: string) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const [left, right] = [await pixels(a), await pixels(b)];
    if (left.length !== right.length) return -1;
    let count = 0;
    for (let at = 0; at < left.length; at += 4) {
      if (left[at] !== right[at] || left[at + 1] !== right[at + 1] || left[at + 2] !== right[at + 2]) count += 1;
    }
    return count;
  }, [one, other]);

/** Whether a screen shows more than one colour: a program has drawn on it. */
const drawn = (page: Page, selector: string) =>
  page.locator(selector).evaluate((screen: HTMLCanvasElement, paper) => {
    // Read from a copy: the screen's own context may not be one that gives pixels back.
    const copy = document.createElement('canvas');
    copy.width = paper.width;
    copy.height = paper.height;
    const context = copy.getContext('2d')!;
    context.drawImage(screen, paper.x, paper.y, paper.width, paper.height, 0, 0, paper.width, paper.height);
    const pixels = context.getImageData(0, 0, paper.width, paper.height).data;
    for (let at = 4; at < pixels.length; at += 4) {
      if (pixels[at] !== pixels[0] || pixels[at + 1] !== pixels[1] || pixels[at + 2] !== pixels[2]) return true;
    }
    return false;
  }, PAPER);

/**
 * Waits until a program has drawn on the screen and the screen has stopped
 * changing, then returns it. A screen can sit still and blank for a while
 * before a slow machine has run anything, and that is not the picture.
 */
async function settled(page: Page, selector: string, finished = true) {
  // A starting program may leave the screen all but blank, so only a finished one is waited for.
  if (finished) await expect.poll(() => drawn(page, selector), { timeout: 30_000 }).toBe(true);
  let last = '';
  await expect.poll(async () => {
    const now = await capture(page, selector);
    const still = now === last;
    last = now;
    return still;
  }, { intervals: [750], timeout: 20_000 }).toBe(true);
  return last;
}

for (const course of COURSES) {
  test(`${course.slug}: each stage's picture matches its finished program`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'One browser is enough: the pictures are the same files everywhere.');
    test.setTimeout(240_000);
    const base = `/systems/sinclair-zx-spectrum/assembly/${course.slug}/`;
    const pictures = path.join('public/images/courses', course.slug);

    await page.goto(base);
    const stages = await page.locator('.course-contents a').evaluateAll((links) =>
      links.map((link) => new URL((link as HTMLAnchorElement).href).pathname.split('/').filter(Boolean).pop()!));
    expect(stages.length).toBeGreaterThan(0);

    const stale: string[] = [];
    for (const stage of stages) {
      await page.goto(`${base}${stage}/`);
      const reference = path.join('src/courses', course.folder, stage, 'reference.asm');
      let selector = '.course-sees .sandbox-screen';
      if (fs.existsSync(reference)) {
        selector = '.course-stage .sandbox-screen';
        await expect(page.locator('.course-stage-check')).toBeEnabled();
        await settled(page, selector, false); // the starting program, run on arrival
        await page.locator('.course-stage .sandbox-source').fill(fs.readFileSync(reference, 'utf8'));
        await page.getByRole('button', { name: 'Run and check' }).click();
        await expect(page.locator('.course-stage-result')).toHaveAttribute('data-outcome', /.+/, { timeout: 30_000 });
      }
      const screen = await settled(page, selector);
      const file = path.join(pictures, `${stage}.png`);
      if (UPDATE) {
        fs.mkdirSync(pictures, { recursive: true });
        fs.writeFileSync(file, Buffer.from(screen, 'base64'));
        continue;
      }
      const saved = fs.existsSync(file) ? fs.readFileSync(file).toString('base64') : '';
      if (!saved || (await difference(page, saved, screen)) !== 0) stale.push(stage);
    }
    expect(stale, 'These pictures no longer match their programs. Run `npm run course:pictures` and look at the results.').toEqual([]);
  });
}
