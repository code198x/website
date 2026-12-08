/**
 * Course pages: a course's index, its stage pages addressed by stable id, and
 * progress carried from a stage back to the index. Meet BASIC is a draft, so
 * it is served at meet-basic-draft in development only.
 * See docs/plans/2026-12-08-course-pages.md.
 */
import { expect, test } from '@playwright/test';

const course = '/systems/sinclair-zx-spectrum/basic/meet-basic-draft/';
const first = `${course}hello-spectrum/colours-everywhere/`;

test('the index lists each arc with its stages, starting at the first', async ({ page }) => {
  await page.goto(course);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meet BASIC');
  await expect(page.getByRole('heading', { level: 2, name: 'Hello, Spectrum' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Postcard' })).toBeVisible();
  const start = page.locator('.course-start-link');
  await expect(start).toHaveText('Start with Border, paper and ink');
  await expect(start).toHaveAttribute('href', first);
  await expect(page.locator('.course-stages li')).toHaveCount(8);
});

test('a stage page has its explanation, its challenge and links along the course', async ({ page }) => {
  await page.goto(first);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Border, paper and ink');
  await expect(page.locator('.stage-eyebrow')).toHaveText('Meet BASIC · Hello, Spectrum · stage 1 of 8');
  await expect(page.locator('.course-stage[data-stage="colours-everywhere"]')).toBeVisible();
  await expect(page.locator('.stage-pager a[rel="next"]')).toHaveAttribute('href', `${course}hello-spectrum/stored-lines/`);
  // The last stage of an arc leads into the next arc.
  await page.goto(`${course}hello-spectrum/title-card/`);
  await expect(page.locator('.stage-pager a[rel="next"]')).toHaveAttribute('href', `${course}postcard/print-at/`);
});

test('passing a stage shows on the index, which then carries on from the next', async ({ page }) => {
  await page.goto(first);
  const stage = page.locator('.course-stage[data-stage="colours-everywhere"]');
  await stage.locator('.sandbox-source').fill('  10 PAPER 6\n  20 CLS\n  30 BORDER 1\n');
  await stage.getByRole('button', { name: 'Run and check' }).click();
  await expect(stage.locator('.course-stage-result')).toContainText('Passed:', { timeout: 30_000 });
  await page.goto(course);
  await expect(page.locator('li[data-stage="colours-everywhere"]')).toHaveAttribute('data-state', 'passed');
  await expect(page.locator('li[data-stage="colours-everywhere"] .course-stage-state')).toHaveText('Passed');
  await expect(page.locator('.course-start-link')).toHaveText('Carry on with Lines, RUN and LIST');
});
