/**
 * Game catalogue — identity, references and coverage.
 *
 * Pure functions over plain data. No Astro imports, deliberately, as in
 * routes.ts: the same implementation serves the site and
 * `scripts/check-catalogue.mjs`, and can be tested without a build.
 *
 * Uniqueness is judged on identity, not genre alone. Two games conflict when
 * they sit on the same system or family and share enough of: the primary
 * genre's root, a core verb, a theme, a showcased feature, and two or more
 * genres in their full mix (primary, blends and segment genres). Blends and
 * minigames are welcome; repeating the same blend is what this finds.
 */

export interface Term { id: string; name: string; broader?: string; vault?: string; system?: string }
export interface Family { id: string; name: string; systems: string[] }
export interface Segment { name: string; role: string; genre: string; verbs?: string[]; addsDepth: string }
export interface Inspiration { vault?: string; title?: string; aspect: string; differs: string; closeness: string; intended: boolean }
export interface Game {
  id: string;
  title: string;
  system: string;
  kind: 'signature' | 'rosetta';
  rosetta?: string;
  status: string;
  genre: string;
  blends?: string[];
  verbs?: string[];
  themes?: string[];
  showcases?: string[];
  toReview?: string[];
  segments?: Segment[];
  patterns?: string[];
  module?: string;
  inspirations?: Inspiration[];
}
export interface Slice {
  id: string;
  title: string;
  system: string;
  status: string;
  teaches: string[];
  games?: string[];
  buildsOn?: string[];
  source?: string;
  run?: { on: string; with?: string };
}
export interface GenreFit {
  id: string;
  system: string;
  fits: { genre: string; level: string; reason?: string; patterns?: string[]; verified?: unknown }[];
  blends?: { genres: string[]; why: string }[];
}
export interface Catalogue {
  games: Game[];
  slices: Slice[];
  genreFit: GenreFit[];
  genres: Term[];
  verbs: Term[];
  themes: Term[];
  features: Term[];
  families: Family[];
  rosetta: { id: string }[];
}
/** Ids that exist elsewhere on the site, for resolving references. */
export interface Known {
  systems: Set<string>;
  vault: Set<string>;     // "category/slug"
  patterns: Set<string>;  // path under src/content/patterns, without extension
  moduleGames: Set<string>;
}

const ACTIVE = (g: { status: string }) => g.status !== 'retired';

/** The top of a genre's `broader` chain. Stops on a cycle rather than looping. */
export function genreRoot(genres: Term[], id: string): string {
  const byId = new Map(genres.map((g) => [g.id, g]));
  const seen = new Set<string>();
  let cur = id;
  while (byId.get(cur)?.broader && !seen.has(cur)) {
    seen.add(cur);
    cur = byId.get(cur)!.broader!;
  }
  return cur;
}

/** Every genre a game contains: primary, blends and segment genres. */
export function genreMix(g: Game): Set<string> {
  return new Set([g.genre, ...(g.blends ?? []), ...(g.segments ?? []).map((s) => s.genre)]);
}

export function familyOf(families: Family[], system: string): string | undefined {
  return families.find((f) => f.systems.includes(system))?.id;
}

/** Unresolved references and broken vocabulary, as readable messages. */
export function unresolved(c: Catalogue, k: Known): string[] {
  const errs: string[] = [];
  const ids = (xs: { id: string }[]) => new Set(xs.map((x) => x.id));
  const genres = ids(c.genres);
  const verbs = ids(c.verbs);
  const themes = ids(c.themes);
  const features = new Map(c.features.map((f) => [f.id, f]));
  const rosetta = ids(c.rosetta);
  const games = ids(c.games);
  const slices = ids(c.slices);
  const need = (ok: boolean, msg: string) => { if (!ok) errs.push(msg); };

  for (const [name, list] of [['genres', c.genres], ['verbs', c.verbs], ['themes', c.themes], ['features', c.features]] as const) {
    const own = ids(list);
    const dupes = list.map((t) => t.id).filter((id, i, a) => a.indexOf(id) !== i);
    for (const d of new Set(dupes)) errs.push(`${name}: id ${d} is defined twice`);
    for (const t of list) {
      if (t.broader) need(own.has(t.broader), `${name}/${t.id}: broader ${t.broader}, which ${name} does not define`);
      if (t.vault) need(k.vault.has(t.vault), `${name}/${t.id}: Vault entry ${t.vault} does not exist`);
    }
  }
  for (const t of c.genres) {
    if (genreRoot(c.genres, t.id) === t.id && t.broader) errs.push(`genres/${t.id}: broader chain loops`);
  }
  for (const f of c.features) need(!!f.system && k.systems.has(f.system), `features/${f.id}: system ${f.system} does not exist`);
  for (const fam of c.families) {
    for (const s of fam.systems) need(k.systems.has(s), `families/${fam.id}: system ${s} does not exist`);
    for (const other of c.families) {
      if (other.id < fam.id) for (const s of fam.systems) need(!other.systems.includes(s), `system ${s} is in two families: ${other.id} and ${fam.id}`);
    }
  }

  for (const g of c.games) {
    const at = `games/${g.id}`;
    need(k.systems.has(g.system), `${at}: system ${g.system} does not exist`);
    for (const x of [g.genre, ...(g.blends ?? []), ...(g.segments ?? []).map((s) => s.genre)]) need(genres.has(x), `${at}: genre ${x} is not in genres.yaml`);
    for (const x of [...(g.verbs ?? []), ...(g.segments ?? []).flatMap((s) => s.verbs ?? [])]) need(verbs.has(x), `${at}: verb ${x} is not in verbs.yaml`);
    for (const x of g.themes ?? []) need(themes.has(x), `${at}: theme ${x} is not in themes.yaml`);
    for (const x of g.showcases ?? []) {
      const f = features.get(x);
      need(!!f, `${at}: feature ${x} is not in features.yaml`);
      if (f) need(f.system === g.system, `${at}: feature ${x} belongs to ${f.system}, not ${g.system}`);
    }
    if (g.rosetta) need(rosetta.has(g.rosetta), `${at}: rosetta set ${g.rosetta} is not in rosetta.yaml`);
    for (const p of g.patterns ?? []) need(k.patterns.has(p), `${at}: pattern ${p} does not exist`);
    if (g.module) need(k.moduleGames.has(g.module), `${at}: no module teaches game ${g.module}`);
    for (const i of g.inspirations ?? []) if (i.vault) need(k.vault.has(i.vault), `${at}: Vault entry ${i.vault} does not exist`);
  }

  for (const s of c.slices) {
    const at = `slices/${s.id}`;
    need(k.systems.has(s.system), `${at}: system ${s.system} does not exist`);
    for (const g of s.games ?? []) need(games.has(g), `${at}: game ${g} is not in the catalogue`);
    for (const b of s.buildsOn ?? []) need(slices.has(b), `${at}: builds on ${b}, which is not a slice`);
    for (const t of s.teaches) if (t.includes('/')) need(k.patterns.has(t), `${at}: pattern ${t} does not exist`);
  }

  for (const fit of c.genreFit) {
    const at = `genre-fit/${fit.id}`;
    need(k.systems.has(fit.system), `${at}: system ${fit.system} does not exist`);
    const seen = new Set<string>();
    for (const row of fit.fits) {
      need(genres.has(row.genre), `${at}: genre ${row.genre} is not in genres.yaml`);
      need(!seen.has(row.genre), `${at}: genre ${row.genre} is rated twice`);
      seen.add(row.genre);
      for (const p of row.patterns ?? []) need(k.patterns.has(p), `${at}: pattern ${p} does not exist`);
    }
    for (const b of fit.blends ?? []) for (const x of b.genres) need(genres.has(x), `${at}: genre ${x} is not in genres.yaml`);
  }
  return errs;
}

export interface Conflict {
  a: string;
  b: string;
  scope: 'system' | 'family';
  shared: string[];      // which axes match
  severity: 'too-close' | 'close';
}

/**
 * Near-duplicate pairs. Score one point each for: same primary-genre root,
 * a shared verb, a shared theme, a shared showcased feature, and two or more
 * shared genres across the full mix. Four or more is too close; three is close.
 */
export function conflicts(c: Catalogue): Conflict[] {
  const out: Conflict[] = [];
  const games = c.games.filter(ACTIVE);
  for (let i = 0; i < games.length; i++) {
    for (let j = i + 1; j < games.length; j++) {
      const a = games[i];
      const b = games[j];
      const famA = familyOf(c.families, a.system);
      const sameSystem = a.system === b.system;
      if (!sameSystem && !(famA && famA === familyOf(c.families, b.system))) continue;
      if (a.rosetta && a.rosetta === b.rosetta) continue;
      const shared: string[] = [];
      if (genreRoot(c.genres, a.genre) === genreRoot(c.genres, b.genre)) shared.push(`genre (${genreRoot(c.genres, a.genre)})`);
      const v = (a.verbs ?? []).filter((x) => (b.verbs ?? []).includes(x));
      if (v.length) shared.push(`verb (${v.join(', ')})`);
      const t = (a.themes ?? []).filter((x) => (b.themes ?? []).includes(x));
      if (t.length) shared.push(`theme (${t.join(', ')})`);
      const f = (a.showcases ?? []).filter((x) => (b.showcases ?? []).includes(x));
      if (f.length) shared.push(`feature (${f.join(', ')})`);
      const mixB = genreMix(b);
      const m = [...genreMix(a)].filter((x) => mixB.has(x));
      if (m.length >= 2) shared.push(`genre mix (${m.join(', ')})`);
      if (shared.length >= 3) {
        out.push({ a: a.id, b: b.id, scope: sameSystem ? 'system' : 'family', shared, severity: shared.length >= 4 ? 'too-close' : 'close' });
      }
    }
  }
  return out;
}

export interface Coverage {
  system: string;
  games: number;
  openGenres: string[];        // natural/workable fit with no active game containing it
  unshowcased: string[];       // features no active game shows off
  unverifiedFits: number;
  unexplainedFits: number;     // rated, but no reason written yet
  toReview: number;            // games with migration-drafted fields awaiting a person
  untaught: string[];          // active games with no slice
  slicesProven: number;        // slices with a recorded run
  slices: number;
}

export function coverage(c: Catalogue): { systems: Coverage[]; verbs: [string, number][]; themes: [string, number][]; inspirations: [string, number][]; vaultCandidates: [string, number][] } {
  const active = c.games.filter(ACTIVE);
  const systems = new Set<string>([
    ...active.map((g) => g.system), ...c.genreFit.map((f) => f.system), ...c.features.map((f) => f.system!),
  ]);
  const rows: Coverage[] = [];
  for (const system of [...systems].sort()) {
    const here = active.filter((g) => g.system === system);
    const contained = new Set(here.flatMap((g) => [...genreMix(g)].flatMap((x) => {
      // a game counts for its genres and every broader genre above them
      const chain = [x];
      let cur = x;
      const seen = new Set<string>();
      while (true) {
        const parent = c.genres.find((t) => t.id === cur)?.broader;
        if (!parent || seen.has(parent)) break;
        seen.add(parent);
        chain.push(parent);
        cur = parent;
      }
      return chain;
    })));
    const fit = c.genreFit.find((f) => f.system === system);
    const slices = c.slices.filter((s) => s.system === system);
    rows.push({
      system,
      games: here.length,
      openGenres: (fit?.fits ?? []).filter((r) => ['natural', 'workable'].includes(r.level) && !contained.has(r.genre)).map((r) => r.genre),
      unshowcased: c.features.filter((f) => f.system === system && !here.some((g) => (g.showcases ?? []).includes(f.id))).map((f) => f.id),
      unverifiedFits: (fit?.fits ?? []).filter((r) => !r.verified).length,
      unexplainedFits: (fit?.fits ?? []).filter((r) => !r.reason).length,
      toReview: here.filter((g) => (g.toReview ?? []).length > 0).length,
      untaught: here.filter((g) => !c.slices.some((s) => (s.games ?? []).includes(g.id))).map((g) => g.id),
      slicesProven: slices.filter((s) => s.run).length,
      slices: slices.length,
    });
  }
  const count = (xs: string[]) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((p, q) => q[1] - p[1]);
  return {
    systems: rows,
    verbs: count(active.flatMap((g) => g.verbs ?? [])),
    themes: count(active.flatMap((g) => g.themes ?? [])),
    inspirations: count(active.flatMap((g) => (g.inspirations ?? []).map((i) => i.vault ?? i.title ?? '?'))),
    // games our concepts honour that the Vault has no entry for yet
    vaultCandidates: count(active.flatMap((g) => (g.inspirations ?? []).filter((i) => !i.vault && i.title).map((i) => i.title!))),
  };
}
