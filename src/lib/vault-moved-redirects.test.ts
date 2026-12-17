import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { vaultMovedRedirects } from './vault-moved-redirects.mjs';

const article = (address: string) => existsSync(`src/content${address}.mdx`);

it.each(Object.entries(vaultMovedRedirects))('%s leads to an article, and hides none', (from, to) => {
  expect(article(to), to).toBe(true);
  expect(article(from), from).toBe(false);
});
