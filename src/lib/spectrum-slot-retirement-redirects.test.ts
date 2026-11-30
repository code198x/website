import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { legacySystemRedirects } from './legacy-system-redirects.mjs';
import { retiredSpectrumSlots, spectrumSlotRetirementRedirects } from './spectrum-slot-retirement-redirects.mjs';

const redirects: Record<string, string> = spectrumSlotRetirementRedirects;
const legacy = legacySystemRedirects() as Record<string, string>;

function catalogueSlugs(track: string): string[] {
  const data = load(readFileSync(`src/content/modules/sinclair-zx-spectrum/${track}.yaml`, 'utf8')) as {
    modules: { slug: string }[];
  };
  return data.modules.map((m) => m.slug);
}

describe('spectrumSlotRetirementRedirects', () => {
  for (const [track, slugs] of Object.entries(retiredSpectrumSlots)) {
    it(`sends every retired ${track} slot to the ${track} track page`, () => {
      for (const slug of slugs) {
        const destination = `/systems/sinclair-zx-spectrum/${track}`;
        expect(redirects[`/sinclair-zx-spectrum/${track}/${slug}`]).toBe(destination);
        expect(redirects[`/systems/sinclair-zx-spectrum/${track}/${slug}`]).toBe(destination);
      }
    });

    it(`lists no ${track} slot that is still in the catalogue`, () => {
      const live = new Set(catalogueSlugs(track));
      expect(slugs.filter((slug) => live.has(slug))).toEqual([]);
    });
  }

  it('does not overlap the catalogue-derived redirects', () => {
    expect(Object.keys(redirects).filter((url) => url in legacy)).toEqual([]);
  });
});
