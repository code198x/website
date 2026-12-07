// Assigns each pattern page its evidence tier from the retained records.
//
// One-time migration for the evidence schema: every page's tier is read off
// the record the floor check would validate it against, using the same
// resolution and classification as scripts/check-pattern-evidence.mjs. Pages
// that already state `evidence` are left alone; `oracle` and `session`
// assignments get the scope caveat the schema requires. Prints a per-tier
// summary and the oracle list for review, and changes nothing when a
// classification is uncertain -- an unclassifiable record stays `documented`
// and is reported for a human decision.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { load } from 'js-yaml';
import {
  samplesRoot,
  referencedRoots,
  recordFor,
  recordsForFamily,
  classify,
  MACHINE_FOLDER,
} from './check-pattern-evidence.mjs';

// Behaviour strength, shared with the floor check's ordering.
const TIER_RANK = { inputs: 0, session: 1, oracle: 2 };

const walk = (d) => readdirSync(d).flatMap((e) => {
  const p = join(d, e);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
});

const samples = samplesRoot();

const machineName = (platform) => {
  try {
    const yaml = load(readFileSync(join('src/content/systems', `${platform}.yaml`), 'utf8'));
    return yaml.name ?? platform;
  } catch {
    return platform;
  }
};

const noteFor = (tier, fm, recordCount) => {
  if (fm.platform === 'cross-platform') {
    const ports = `${recordCount} machine port${recordCount === 1 ? '' : 's'}`;
    if (tier === 'oracle') {
      return `All ${ports} carrying records carry fault-controlled checks. Recorded in Emu198x cores; behaviour on original hardware is not proven.`;
    }
    return `All ${ports} carrying records are live-session records with per-call checks; no port has fault controls. Recorded in Emu198x cores; behaviour on original hardware is not proven.`;
  }
  const name = machineName(fm.platform);
  if (tier === 'oracle') {
    return `Retained evidence was recorded in Emu198x's ${name} core with deliberately faulty builds rejected; behaviour on original hardware is not proven.`;
  }
  return `Retained evidence records a live Emu198x ${name} session with per-call checks but no deliberately faulty controls; behaviour on original hardware is not proven.`;
};

const files = walk('src/content/patterns');
const counts = { oracle: 0, session: 0, inputs: 0, documented: 0, uncertain: 0 };
const oracle = [];
const uncertain = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (!text.startsWith('---')) continue;
  const end = text.indexOf('\n---', 3);
  if (end === -1) continue;
  const fm = load(text.slice(4, end));
  if (fm.evidence) {
    counts[fm.evidence] = (counts[fm.evidence] ?? 0) + 1;
    if (fm.evidence === 'oracle') oracle.push(file);
    continue;
  }
  const slug = basename(file, '.mdx');

  let tier = 'documented';
  let recordCount = 0;
  if (fm.platform === 'cross-platform') {
    const records = recordsForFamily(slug, samples);
    const ranks = records.map(
      (r) => TIER_RANK[classify(JSON.parse(readFileSync(r, 'utf8'))) ?? 'inputs'],
    );
    if (records.length) {
      // The contract's claim is the weakest tier its ports actually reach.
      const weakest = Math.min(...ranks);
      tier = ['inputs', 'session', 'oracle'][weakest];
      recordCount = records.length;
    }
  } else {
    const candidates = [];
    const mapped = MACHINE_FOLDER[fm.platform] ?? fm.platform;
    if (mapped !== 'cross-platform') candidates.push(mapped);
    for (const root of referencedRoots(text)) {
      if (root !== 'cross-platform' && !candidates.includes(root)) candidates.push(root);
    }
    let record = null;
    for (const root of candidates) {
      record = recordFor(root, fm, slug, samples);
      if (record) break;
    }
    if (record) {
      const found = classify(JSON.parse(readFileSync(record, 'utf8')));
      if (found) {
        tier = found;
        recordCount = 1;
      } else {
        tier = null; // unclassifiable record needs a human decision
      }
    }
  }

  if (tier === null) {
    counts.uncertain += 1;
    uncertain.push(file);
    continue;
  }
  counts[tier] += 1;
  if (tier === 'oracle') oracle.push(file);

  // text is `---\n<frontmatter>\n---\n<body>`: frontmatter carries no
  // trailing newline and the slice from `end` begins with one.
  const additions = [`evidence: ${tier}`];
  if (tier === 'oracle' || tier === 'session') {
    additions.push(`evidence_note: "${noteFor(tier, fm, recordCount)}"`);
  }
  const written =
    '---\n' + text.slice(4, end) + '\n' + additions.join('\n') + '\n' + text.slice(end + 1);
  writeFileSync(file, written);
}

console.log('Assigned tiers:', JSON.stringify(counts));
console.log('\nUncertain (left documented, need a human decision):');
for (const f of uncertain) console.log('  ' + f);
console.log(`\nOracle claims (${oracle.length}) for review:`);
for (const f of oracle) console.log('  ' + f);
