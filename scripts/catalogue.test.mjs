import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conflicts, coverage, genreRoot, unresolved } from '../src/lib/catalogue.ts';

const genres = [
  { id: 'platformer', name: 'Platformer' },
  { id: 'flip-screen-platformer', name: 'Flip-screen', broader: 'platformer' },
  { id: 'stealth', name: 'Stealth' },
  { id: 'puzzle', name: 'Puzzle' },
  { id: 'maze-game', name: 'Maze' },
];
const base = (over) => ({
  kind: 'signature', status: 'idea', system: 'zx', genre: 'platformer', blends: [],
  verbs: ['jump'], themes: ['night'], showcases: ['zx-attrs'], segments: [], ...over,
});
const cat = (games, extra = {}) => ({
  games, slices: [], genreFit: [], genres, verbs: [{ id: 'jump' }, { id: 'dig' }],
  themes: [{ id: 'night' }, { id: 'garden' }], features: [{ id: 'zx-attrs', system: 'zx' }],
  families: [], rosetta: [], ...extra,
});
const known = { systems: new Set(['zx', 'c64', 'tc2068']), vault: new Set(['games/jet-set-willy']), patterns: new Set(), moduleGames: new Set() };

test('genreRoot climbs broader and survives a loop', () => {
  assert.equal(genreRoot(genres, 'flip-screen-platformer'), 'platformer');
  assert.equal(genreRoot([{ id: 'a', broader: 'b' }, { id: 'b', broader: 'a' }], 'a').length, 1);
});

test('sub-genre plus shared verb, theme and feature on one system is too close', () => {
  const c = cat([base({ id: 'zx/a', title: 'A' }), base({ id: 'zx/b', title: 'B', genre: 'flip-screen-platformer' })]);
  const [p] = conflicts(c);
  assert.equal(p.severity, 'too-close');
  assert.equal(p.scope, 'system');
});

test('same genre alone is fine', () => {
  const c = cat([base({ id: 'zx/a' }), base({ id: 'zx/b', verbs: ['dig'], themes: ['garden'], showcases: [] })]);
  assert.deepEqual(conflicts(c), []);
});

test('family members are compared; unrelated machines are not', () => {
  const games = [base({ id: 'zx/a' }), base({ id: 'tc/b', system: 'tc2068', showcases: [] })];
  assert.equal(conflicts(cat(games)).length, 0);
  const fam = [{ id: 'spectrum', name: 'Spectrum', systems: ['zx', 'tc2068'] }];
  assert.equal(conflicts(cat(games, { families: fam }))[0].scope, 'family');
});

test('a repeated blend counts, through segments too', () => {
  const a = base({ id: 'zx/a', genre: 'stealth', blends: ['puzzle'], verbs: ['dig'], themes: ['garden'], showcases: [] });
  const b = base({ id: 'zx/b', genre: 'stealth', verbs: ['dig'], themes: ['night'], showcases: [],
    segments: [{ name: 'Lens room', role: 'puzzle', genre: 'puzzle', addsDepth: 'x' }] });
  const [p] = conflicts(cat([a, b]));
  assert.ok(p.shared.some((s) => s.startsWith('genre mix')));
});

test('rosetta set members and retired games are exempt', () => {
  const r = { kind: 'rosetta', rosetta: 'digger' };
  assert.equal(conflicts(cat([base({ id: 'zx/a', ...r }), base({ id: 'zx/b', ...r })])).length, 0);
  assert.equal(conflicts(cat([base({ id: 'zx/a' }), base({ id: 'zx/b', status: 'retired' })])).length, 0);
});

test('unresolved references are reported', () => {
  const c = cat([base({ id: 'zx/a', system: 'nope', verbs: ['leap'], showcases: ['c64-sid'],
    inspirations: [{ vault: 'games/missing', aspect: 'x', differs: 'y', closeness: 'influence', intended: true }] })]);
  const errs = unresolved(c, known).join('\n');
  for (const s of ['system nope', 'verb leap', 'feature c64-sid', 'games/missing']) assert.match(errs, new RegExp(s));
});

test('a feature from another system is rejected', () => {
  const c = cat([base({ id: 'c64/a', system: 'c64' })]);
  assert.match(unresolved(c, known).join('\n'), /belongs to zx, not c64/);
});

test('coverage finds open genres, unshowcased features and untaught games', () => {
  const c = cat([base({ id: 'zx/a', showcases: [] })], {
    genreFit: [{ id: 'zx', system: 'zx', fits: [
      { genre: 'flip-screen-platformer', level: 'natural', reason: 'r' },
      { genre: 'maze-game', level: 'natural', reason: 'r' },
      { genre: 'stealth', level: 'impractical', reason: 'r' },
    ] }],
  });
  const [row] = coverage(c).systems;
  assert.deepEqual(row.openGenres, ['flip-screen-platformer', 'maze-game']);
  assert.deepEqual(row.unshowcased, ['zx-attrs']);
  assert.deepEqual(row.untaught, ['zx/a']);
  assert.equal(row.unverifiedFits, 3);
});
