#!/usr/bin/env node
/**
 * Check the game catalogue (src/content/catalogue) before the site is built.
 *
 * Errors exit non-zero: a game, slice or genre-fit row that names a system,
 * genre, verb, theme, feature, pattern, Vault entry or slice that nothing
 * defines. Near-duplicate games are warnings, because judging closeness is a
 * design decision; `--strict` makes "too close" pairs errors too.
 *
 *   node scripts/check-catalogue.mjs              references + near-duplicates
 *   node scripts/check-catalogue.mjs --strict     too-close pairs fail
 *   node scripts/check-catalogue.mjs --coverage   gaps per system, overused verbs/themes
 *   node scripts/check-catalogue.mjs --json       machine-readable output
 *
 * Schemas live in src/content.config.ts; logic in src/lib/catalogue.ts.
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';
import { conflicts, coverage, unresolved } from '../src/lib/catalogue.ts';

const SRC = path.join(import.meta.dirname, '..', 'src', 'content');
const CAT = path.join(SRC, 'catalogue');
const args = new Set(process.argv.slice(2));

const readList = (name) => {
  const file = path.join(CAT, name);
  return existsSync(file) ? (load(readFileSync(file, 'utf8')) ?? []) : [];
};
const readDir = (dir) => {
  const base = path.join(CAT, dir);
  if (!existsSync(base)) return [];
  return globSync('**/*.yaml', { cwd: base }).sort().map((rel) => ({
    id: rel.replace(/\.yaml$/, ''),
    ...load(readFileSync(path.join(base, rel), 'utf8')),
  }));
};
const paths = (dir, ext) => new Set(globSync(`**/*.${ext}`, { cwd: path.join(SRC, dir) }).map((p) => p.replace(new RegExp(`\\.${ext}$`), '')));

const catalogue = {
  games: readDir('games'),
  slices: readDir('slices'),
  genreFit: readDir('genre-fit'),
  genres: readList('genres.yaml'),
  verbs: readList('verbs.yaml'),
  themes: readList('themes.yaml'),
  features: readList('features.yaml'),
  families: readList('families.yaml'),
  rosetta: readList('rosetta.yaml'),
};
const moduleGames = new Set(globSync('**/*.yaml', { cwd: path.join(SRC, 'modules') })
  .flatMap((rel) => (load(readFileSync(path.join(SRC, 'modules', rel), 'utf8'))?.modules ?? []).map((m) => m.game).filter(Boolean)));
const known = {
  systems: paths('systems', 'yaml'),
  vault: paths('vault', 'mdx'),
  patterns: paths('patterns', 'mdx'),
  moduleGames,
};

const errors = unresolved(catalogue, known);
const pairs = conflicts(catalogue);
const strictFails = args.has('--strict') ? pairs.filter((p) => p.severity === 'too-close') : [];
const report = args.has('--coverage') ? coverage(catalogue) : undefined;

if (args.has('--json')) {
  console.log(JSON.stringify({ errors, conflicts: pairs, coverage: report }, null, 2));
} else {
  const n = catalogue.games.length;
  console.log(`catalogue: ${n} game${n === 1 ? '' : 's'}, ${catalogue.slices.length} slices, ${catalogue.genreFit.length} genre-fit files`);
  for (const e of errors) console.error(`  error: ${e}`);
  for (const p of pairs) {
    const tag = strictFails.includes(p) ? 'error' : 'warning';
    console[tag === 'error' ? 'error' : 'warn'](`  ${tag}: ${p.severity} on the same ${p.scope}: ${p.a} and ${p.b} share ${p.shared.join('; ')}`);
  }
  if (report) {
    for (const r of report.systems) {
      console.log(`\n${r.system}: ${r.games} games; slices ${r.slicesProven}/${r.slices} proven to run`);
      if (r.openGenres.length) console.log(`  open genres (natural or workable, no game yet): ${r.openGenres.join(', ')}`);
      if (r.unshowcased.length) console.log(`  features nothing shows off: ${r.unshowcased.join(', ')}`);
      if (r.unverifiedFits) console.log(`  unverified genre-fit rows: ${r.unverifiedFits}`);
      if (r.unexplainedFits) console.log(`  genre-fit rows with no reason yet: ${r.unexplainedFits}`);
      if (r.toReview) console.log(`  games with migration-drafted fields to review: ${r.toReview}`);
      if (r.untaught.length) console.log(`  games with no slices: ${r.untaught.join(', ')}`);
    }
    const top = (xs) => xs.slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
    console.log(`\nmost-used verbs: ${top(report.verbs)}`);
    console.log(`most-used themes: ${top(report.themes)}`);
    console.log(`most-used inspirations: ${top(report.inspirations)}`);
    console.log(`honoured games with no Vault entry: ${report.vaultCandidates.map(([k]) => k).join(', ') || 'none'}`);
  }
}
process.exit(errors.length || strictFails.length ? 1 : 0);
