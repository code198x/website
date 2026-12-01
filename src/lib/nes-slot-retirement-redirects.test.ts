import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { legacySystemRedirects } from './legacy-system-redirects.mjs';
import { retiredNesSlots, nesSlotRetirementRedirects } from './nes-slot-retirement-redirects.mjs';

const redirects: Record<string, string> = nesSlotRetirementRedirects;
const legacy = legacySystemRedirects() as Record<string, string>;
const slots: Record<string, Record<string, string[]>> = retiredNesSlots;

function catalogueSlugs(platform: string, track: string): string[] {
  const data = load(readFileSync(`src/content/modules/${platform}/${track}.yaml`, 'utf8')) as {
    modules: { slug: string }[];
  };
  return data.modules.map((m) => m.slug);
}

describe('nesSlotRetirementRedirects', () => {
  for (const [platform, tracks] of Object.entries(slots)) {
    for (const [track, slugs] of Object.entries(tracks)) {
      it(`sends every retired ${platform} ${track} slot to the ${track} track page`, () => {
        expect(slugs.length).toBeGreaterThan(0);
        for (const slug of slugs) {
          const destination = `/systems/${platform}/${track}`;
          expect(redirects[`/${platform}/${track}/${slug}`]).toBe(destination);
          expect(redirects[`/systems/${platform}/${track}/${slug}`]).toBe(destination);
        }
      });

      it(`lists no ${platform} ${track} slot that is still in the catalogue`, () => {
        const live = new Set(catalogueSlugs(platform, track));
        expect(slugs.filter((slug) => live.has(slug))).toEqual([]);
      });
    }
  }

  it('covers all 14 retired slots', () => {
    const count = Object.values(slots).flatMap((tracks) => Object.values(tracks)).flat().length;
    expect(count).toBe(14);
  });

  it('does not overlap the catalogue-derived redirects', () => {
    expect(Object.keys(redirects).filter((url) => url in legacy)).toEqual([]);
  });
});
