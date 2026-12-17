import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { scriptJson, vaultStructuredData, type VaultFacts } from './vault-structured-data';

const site = {
  url: 'https://code198x.com',
  titles: new Map([['magazines/sinclair-user', 'Sinclair User']]),
  platformNames: { 'sinclair-zx-spectrum': 'ZX Spectrum' },
};
const describeEntry = (id: string, data: Partial<VaultFacts>) =>
  vaultStructuredData(id, { title: 'T', summary: 'S', category: id.split('/')[0], ...data }, site) as Record<string, any>;
const sourced = (...fields: string[]) => Object.fromEntries(fields.map((field) => [field, [{ title: 'A source' }]]));

describe('what an entry is about', () => {
  it('gives a machine its name and the year it came out', () => {
    const { about } = describeEntry('systems/sinclair-zx-spectrum', { title: 'Sinclair ZX Spectrum', introduced: 1982, sources: sourced('introduced') });
    expect(about).toEqual({ '@type': 'ProductModel', name: 'Sinclair ZX Spectrum', releaseDate: '1982', '@id': 'https://code198x.com/vault/systems/sinclair-zx-spectrum/#subject' });
  });
  it('leaves out a date that has no source', () => {
    expect(describeEntry('games/g', { released: 1984 }).about).not.toHaveProperty('datePublished');
    expect(describeEntry('games/g', { released: 1984, sources: sourced('released') }).about.datePublished).toBe('1984');
  });
  it('does not call a bought company dissolved', () => {
    const company = { founded: 1980, ended: 1988, sources: sourced('founded', 'ended') };
    expect(describeEntry('companies/c', { ...company, ended_as: 'acquired' }).about).not.toHaveProperty('dissolutionDate');
    expect(describeEntry('companies/c', company).about).not.toHaveProperty('dissolutionDate');
    expect(describeEntry('companies/c', { ...company, ended_as: 'dissolved' }).about.dissolutionDate).toBe('1988');
  });
  it('does not call two people one person, or a kind of hardware a product', () => {
    expect(describeEntry('people/p', { title: 'The Oliver Twins' }).about['@type']).toBe('Thing');
    expect(describeEntry('people/p', { title: 'Matthew Smith' }).about['@type']).toBe('Person');
    expect(describeEntry('hardware/d-pad', { title: 'D-pad', introduced: 1982, sources: sourced('introduced') }).about['@type']).toBe('Thing');
  });
  it('gives a chip its name, not the headline of its article', () => {
    expect(describeEntry('hardware/sid-chip', { title: 'SID: The Sound of the C64' }).about.name).toBe('SID');
    expect(describeEntry('hardware/vic-ii', { title: 'Inside the VIC-II' }).about.name).toBe('VIC-II');
    expect(describeEntry('games/g', { title: 'Batman: The Movie' }).about.name).toBe('Batman: The Movie');
  });
  it('names the platforms', () => {
    expect(describeEntry('games/g', { platforms: ['sinclair-zx-spectrum', 'xbox-one', 'cross-platform'] }).about.gamePlatform).toEqual(['ZX Spectrum', 'xbox one']);
  });
});

describe('citations', () => {
  const cite = (...list: object[]) => describeEntry('games/g', { sources: { released: list as any } }).citation;
  it('cites a magazine by its issue, as part of the magazine with its own entry', () => {
    expect(cite({ ref: 'magazines/sinclair-user', kind: 'magazine', date: '1986-06', issue: 51, page: '47', note: 'a quotation' })).toEqual([{
      '@type': 'PublicationIssue', name: 'Sinclair User, issue 51', issueNumber: '51', datePublished: '1986-06',
      isPartOf: { '@type': 'Periodical', '@id': 'https://code198x.com/vault/magazines/sinclair-user/#subject', name: 'Sinclair User', url: 'https://code198x.com/vault/magazines/sinclair-user/' },
    }]);
    expect(cite({ ref: 'magazines/sinclair-user', date: '1986-06' })[0].name).toBe('Sinclair User, June 1986');
    expect(cite({ ref: 'magazines/sinclair-user' })[0]['@type']).toBe('Periodical');
  });
  it('cites other works by title', () => {
    expect(cite({ title: 'A book', kind: 'book', date: '1983' })).toEqual([{ '@type': 'Book', name: 'A book', datePublished: '1983' }]);
    expect(cite({ title: 'A page', kind: 'database' })).toEqual([{ '@type': 'CreativeWork', name: 'A page' }]);
    expect(cite({ title: 'A real C64', kind: 'hardware' })).toEqual(['A real C64']);
  });
  it('gives only the year of a date a machine could not read', () => {
    expect(cite({ title: 'A journal', date: '1991 (Fall)' })[0].datePublished).toBe('1991');
    expect(cite({ title: 'A journal', date: '1991-13x' })[0]).not.toHaveProperty('datePublished');
  });
  it('cites a source once, however many facts rest on it', () => {
    const data = describeEntry('companies/c', { sources: sourced('founded', 'ended') });
    expect(data.citation).toHaveLength(1);
    expect(describeEntry('companies/c', {})).not.toHaveProperty('citation');
  });
});

it('says when the article last changed, if that is known', () => {
  const data = { title: 'T', summary: 'S', category: 'games' };
  expect(vaultStructuredData('games/g', data, { ...site, changed: '2026-11-26' })).toHaveProperty('dateModified', '2026-11-26');
  expect(vaultStructuredData('games/g', data, site)).not.toHaveProperty('dateModified');
});

it('cannot close its script element early', () => {
  const json = scriptJson(describeEntry('games/g', { title: '</script><b>' }));
  expect(json).not.toContain('<');
  expect(JSON.parse(json).headline).toBe('</script><b>');
});

it('puts no private path or source note into any entry', () => {
  const root = 'src/content/vault';
  const entries = fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.mdx')).map((file) => {
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(root, file), 'utf8'))![1];
    return { id: file.slice(0, -4).split(path.sep).join('/'), data: yaml.load(frontmatter, { schema: yaml.JSON_SCHEMA }) as VaultFacts };
  });
  const titles = new Map(entries.map(({ id, data }) => [id, data.title]));
  expect(entries.length).toBeGreaterThan(1000);
  for (const { id, data } of entries) {
    const json = scriptJson(vaultStructuredData(id, data, { ...site, titles }));
    expect(json, id).not.toMatch(/\/Users\/|\/Volumes\/|\/home\/|\/private\/|reference\/(by-|_)|_raw-extracts|\.sqlite|\.pdf/i);
    expect(json, id).not.toMatch(/"(note|page)":/);
    expect(json, id).not.toContain('undefined');
  }
});
