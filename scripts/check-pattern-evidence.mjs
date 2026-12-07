// Checks the pattern library's evidence claims against the retained records.
//
// Every pattern page states an `evidence` tier naming how far its claims have
// been exercised. The tier is a claim, and this script is its floor: an
// `oracle` claim requires a record that replays calls against independent
// model state and rejects deliberately faulty builds; a `session` claim
// requires a live machine run record; an `inputs` claim requires a recorded
// inputs record; `documented` is the honest default for a pattern with no
// executable record. A claim that outruns its record fails here, loudly.
//
// `oracle` and `session` pages must also carry `evidence_note`, one line
// scoping what was and was not proven (emulator, not original hardware, and
// so on). `choose_when`, when present, is a list of prose conditions that
// select this pattern over its alternatives.
//
// The records live in the sibling code-samples checkout (CODE_SAMPLES_PATH,
// then ../code-samples, then ./code-samples).
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { load } from 'js-yaml';

const walk = (d) => readdirSync(d).flatMap((e) => {
  const p = join(d, e);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
});

export const samplesRoot = () => {
  for (const candidate of [
    process.env.CODE_SAMPLES_PATH,
    resolve(process.cwd(), '../code-samples'),
    resolve(process.cwd(), 'code-samples'),
  ]) {
    if (candidate && existsSync(candidate)) return resolve(candidate);
  }
  return null;
};

// Website platform slugs that differ from the code-samples machine folder.
export const MACHINE_FOLDER = {
  colecovision: 'coleco-colecovision',
  'nintendo-nes': 'nintendo-entertainment-system',
  'atari-800': 'atari-800xl',
  'game-boy': 'nintendo-game-boy',
};

// The page's own CodeFromFile sources name the folders its code really lives
// in; they join the mapped platform folder as record candidates.
export const referencedRoots = (text) => {
  const roots = new Set();
  for (const m of text.matchAll(/src="([^"]+)"/g)) {
    const src = m[1];
    if (src.startsWith('/') || src.startsWith('http') || !src.includes('/')) continue;
    roots.add(src.split('/')[0]);
  }
  return roots;
};

export const recordFor = (root, fm, slug, samples) => {
  const segments = [fm.platform === 'cross-platform' ? null : fm.language, fm.category, slug]
    .filter(Boolean);
  const exact = join(root, 'patterns', ...segments, 'verification', 'results.json');
  if (existsSync(exact)) return exact;
  // Shared patterns live without the language level; per-machine patterns
  // whose page omits CodeFromFile are found by name under the machine folder.
  const loose = join(root, 'patterns', fm.category, slug, 'verification', 'results.json');
  if (existsSync(loose)) return loose;
  const domain = join(samples, root, 'patterns');
  if (!existsSync(domain)) return null;
  const queue = [domain];
  while (queue.length) {
    const dir = queue.shift();
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === slug && existsSync(join(p, 'verification', 'results.json'))) return join(p, 'verification', 'results.json');
        queue.push(p);
      }
    }
  }
  return null;
};

// A cross-platform contract has no run of its own: its evidence is the union
// of its machine ports, so the claim must hold for every port that has a
// record, and at least one port must have one.
export const recordsForFamily = (slug, samples) => {
  const records = [];
  for (const machine of readdirSync(samples, { withFileTypes: true })) {
    if (!machine.isDirectory()) continue;
    const domain = join(samples, machine.name, 'patterns');
    if (!existsSync(domain)) continue;
    const queue = [domain];
    while (queue.length) {
      const dir = queue.shift();
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (!e.isDirectory()) continue;
        if (e.name === slug && existsSync(join(p, 'verification', 'results.json'))) {
          records.push(join(p, 'verification', 'results.json'));
        } else {
          queue.push(p);
        }
      }
    }
  }
  return records;
};

// The shapes a retained record can take. An oracle record carries the
// completed builds it judges -- a `variants` object, a `positive` section
// beside a `fault` section, or a `negative_control` / rejected mutant whose
// record shows a deliberately faulty build being caught. A recorded-inputs
// record lists topics/cases rather than a live run. A live run that names
// its target but no machine identity (host-side or snapshot-start records)
// is still a session. Anything else naming a machine is a session too.
// Exported for the tier assigner, which shares this one classification with
// the floor check.
export const variantSections = (r) => {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  if (r.variants && typeof r.variants === 'object' && !Array.isArray(r.variants)) {
    return r.variants;
  }
  if ('positive' in r && 'fault' in r) {
    return { positive: r.positive, fault: r.fault };
  }
  return null;
};

export const classify = (r) => {
  const sections = variantSections(r);
  if (sections && Object.keys(sections).length >= 2
    && Object.values(sections).some((v) => v && typeof v === 'object'
      && Object.keys(v).some((k) => /fault|mismatch/i.test(k)))) {
    return 'oracle';
  }
  if (r && typeof r === 'object' && !Array.isArray(r)
    && (('negative_control' in r && r.negative_control)
      || r.extra_word_mutant_rejected === true)) {
    return 'oracle';
  }
  if (Array.isArray(r) || (r && typeof r === 'object'
    && ('topic' in r || ('cases' in r && 'language' in r)))) {
    return 'inputs';
  }
  if (r && typeof r === 'object'
    && ['machine_id', 'system', 'machine'].some((k) => k in r)) {
    return 'session';
  }
  if (r && typeof r === 'object' && r.status === 'passed'
    && typeof r.target === 'string' && r.target) {
    return 'session';
  }
  return null;
};

// Behaviour strength: an oracle record is a live run plus fault controls, a
// session record is a live run, an inputs record proves structure only. A
// claim is floored at its own tier, so a family page may claim the weakest
// tier its ports actually reach.
const TIER_RANK = { inputs: 0, session: 1, oracle: 2 };

const main = () => {
  const samples = samplesRoot();
  if (!samples) {
    console.error('check-pattern-evidence: no code-samples checkout found');
    process.exit(2);
  }

  const files = walk('src/content/patterns');
  const problems = [];

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (!text.startsWith('---')) continue;
    const end = text.indexOf('\n---', 3);
    if (end === -1) continue;
    let fm;
    try {
      fm = load(text.slice(4, end));
    } catch {
      problems.push(`${file}: unparseable frontmatter`);
      continue;
    }
    const slug = basename(file, '.mdx');
    const claim = fm.evidence ?? 'documented';

    if (!['oracle', 'session', 'inputs', 'documented'].includes(claim)) {
      problems.push(`${file}: unknown evidence tier "${claim}"`);
    }
    if (Array.isArray(fm.choose_when)
      && fm.choose_when.some((c) => typeof c !== 'string' || !c.trim())) {
      problems.push(`${file}: choose_when entries must be non-empty strings`);
    }
    if ((claim === 'oracle' || claim === 'session') && !fm.evidence_note) {
      problems.push(`${file}: ${claim} evidence requires evidence_note`);
    }
    if (claim === 'documented') continue;

    let recordPaths;
    if (fm.platform === 'cross-platform') {
      recordPaths = recordsForFamily(slug, samples);
      if (!recordPaths.length) {
        problems.push(`${file}: claims ${claim} but no machine port has a retained record`);
        continue;
      }
    } else {
      const candidates = [];
      const mapped = MACHINE_FOLDER[fm.platform] ?? fm.platform;
      if (mapped !== 'cross-platform') candidates.push(mapped);
      for (const root of referencedRoots(text)) {
        if (root !== 'cross-platform' && !candidates.includes(root)) candidates.push(root);
      }
      recordPaths = [];
      for (const root of candidates) {
        const found = recordFor(root, fm, slug, samples);
        if (found) {
          recordPaths = [found];
          break;
        }
      }
    }

    if (!recordPaths.length) {
      problems.push(`${file}: claims ${claim} but no retained record was found`);
      continue;
    }
    for (const record of recordPaths) {
      let parsed;
      try {
        parsed = JSON.parse(readFileSync(record, 'utf8'));
      } catch {
        problems.push(`${file}: retained record is not valid JSON (${record})`);
        continue;
      }
      const actual = classify(parsed);
      if (claim !== 'documented'
        && (actual === null || TIER_RANK[actual] < TIER_RANK[claim])) {
        problems.push(`${file}: claims ${claim} but the retained record is ${actual ?? 'unclassifiable'} (${record})`);
      }
    }
  }

  if (problems.length) {
    console.error(`Pattern evidence: ${problems.length} problem(s)`);
    for (const p of problems) console.error('  ' + p);
    process.exit(1);
  }
  console.log(`Pattern evidence: clean (${files.length} pages).`);
};

// Run only when invoked directly, so the tier assigner can import the
// resolution and classification without triggering the check.
import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
