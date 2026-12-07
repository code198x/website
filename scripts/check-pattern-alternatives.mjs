// Checks the pattern library's tradeoff cross-references.
//
// `consider_instead` entries name sibling patterns by SHORT pattern name (the
// same convention `related.patterns` uses, not a path slug): a name resolves if
// any pattern file in the library has that name. A dangling name means either a
// typo or a promise about a pattern that does not exist yet - both are worth
// catching at lint time rather than at render time.
//
// Also checks that `costs`, when present, is a non-empty list of non-empty
// strings, and that a pattern carrying `consider_instead` also says *why* in a
// "When not to use this" section.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { load } from 'js-yaml';

const walk = (d) => readdirSync(d).flatMap((e) => {
  const p = join(d, e);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
});

const files = walk('src/content/patterns');

// Short-name index: pattern name -> all files providing it.
const byName = new Map();
for (const file of files) {
  const name = basename(file, '.mdx');
  if (!byName.has(name)) byName.set(name, []);
  byName.get(name).push(file);
}

const problems = [];
const rel = (f) => f.replace(/^src\/content\/patterns\//, '');

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (!text.startsWith('---')) continue;
  const end = text.indexOf('\n---', 3);
  if (end === -1) continue;
  let fm;
  try {
    fm = load(text.slice(4, end));
  } catch (e) {
    problems.push([file, '-', `frontmatter does not parse (${e.message})`]);
    continue;
  }
  if (!fm || typeof fm !== 'object') continue;
  const label = rel(file);

  const costs = fm.costs;
  if (costs !== undefined) {
    if (!Array.isArray(costs) || costs.length === 0) {
      problems.push([label, '-', 'costs must be a non-empty list', JSON.stringify(costs)]);
    } else {
      costs.forEach((c, i) => {
        if (typeof c !== 'string' || !c.trim()) {
          problems.push([label, '-', `costs[${i}] must be a non-empty string`, JSON.stringify(c)]);
        }
      });
    }
  }

  const instead = fm.consider_instead;
  if (instead !== undefined) {
    if (!Array.isArray(instead) || instead.length === 0) {
      problems.push([label, '-', 'consider_instead must be a non-empty list', JSON.stringify(instead)]);
    } else {
      for (const name of instead) {
        if (typeof name !== 'string' || !byName.has(name)) {
          problems.push([label, '-', `consider_instead references unknown pattern "${name}"`]);
        } else if (byName.get(name).includes(file)) {
          problems.push([label, '-', 'consider_instead references itself']);
        }
      }
    }
    if (!/^## When not to use this/m.test(text)) {
      problems.push([label, '-', 'has consider_instead but no "## When not to use this" section']);
    }
  }
}

if (problems.length) {
  console.error(`Pattern alternatives: ${problems.length} problem(s).\n`);
  for (const [file, line, what, extra] of problems.slice(0, 20)) {
    console.error(`  ${file}${line !== '-' ? ':' + line : ''}  ${what}${extra ? ' ' + extra : ''}`);
  }
  if (problems.length > 20) console.error(`  ... and ${problems.length - 20} more`);
  process.exit(1);
}
console.log(`Pattern alternatives: clean (${files.length} patterns).`);
