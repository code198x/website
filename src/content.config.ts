import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { COLOUR_ROLES, CONFIDENCES } from './lib/machine-colours';
import { PRIVATE_SOURCE } from './lib/system-capability';

// CPU families a system can be keyed by — shared by the primary and secondary
// architecture fields on the systems collection.
const cpuArchitectures = z.enum([
  // DEC word-addressed families (distinct instruction sets)
  'pdp-1',
  'pdp-8',
  'pdp-10',
  // 8-bit families
  '8080',      // Intel 8080/8085
  'f8',        // Fairchild F8
  '1802',      // RCA CDP1802
  'mcs48',     // Intel MCS-48 (8048/8049)
  'cp1610',    // General Instrument CP1610
  'tms9900',   // Texas Instruments TMS9900
  '6502',      // MOS 6502 and variants
  'huc6280',   // Hudson HuC6280 (PC Engine) — extended 65C02, own encoding extensions
  'z80',       // Zilog Z80
  'sm83',      // Sharp SM83/LR35902 (Game Boy) — Z80-flavoured, not Z80-compatible
  '6800',      // Motorola 6800/6801/6803
  '6809',      // Motorola 6809
  // 16-bit families
  '65c816',    // WDC 65C816 (16-bit 6502)
  'x86',       // Intel 8086/8088 and successors
  '68000',     // Motorola 68000
  // 32-bit families
  'arm',       // ARM (Acorn RISC Machine)
  'sh2',       // Hitachi SuperH SH-2
  'v810',      // NEC V810
  'mips',      // MIPS R3000/R4300
  // Later generations
  'sh4',       // Hitachi SuperH SH-4
  'tlcs900',   // Toshiba TLCS-900
]);

// Platform/system definitions - the source of truth for all platform data
// One capability field: a statement for a reader and the public sources that
// support it (docs: specifications/system-profile.md).
const capabilityField = z.object({
  value: z.string().min(1),
  sources: z.array(z.string().min(1).refine((s) => !PRIVATE_SOURCE.test(s), 'sources must be public works, not local paths')).min(1),
}).strict();

const systems = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/systems' }),
  schema: z.object({
    // Identity
    name: z.string(),
    shortName: z.string(),
    year: z.number(),
    color: z.string(),
    // Curated, sourced machine colours (family-visual-identity.md §3). Optional:
    // a machine without them takes its project's spot ink.
    colours: z.array(z.object({
      name: z.string(),
      hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      role: z.enum(COLOUR_ROLES),
      primary: z.boolean().default(false),
      confidence: z.enum(CONFIDENCES),
      source: z.string().min(1),
    })).optional()
      .refine((c) => !c || c.filter((x) => x.primary).length <= 1, 'at most one primary colour'),
    tagline: z.string(),

    // Classification
    type: z.enum(['computer', 'minicomputer', 'console', 'handheld']),
    bits: z.enum(['8', '12', '16', '18', '32', '36', '64', '128']),
    region: z.enum([
      // Core markets
      'US', 'UK', 'Japan', 'Europe', 'Netherlands',
      // Regional scenes — first-class per the cultural-scope axis (see umbrella CLAUDE.md).
      // Add new values as catalogued machines require them; not speculatively.
      'USSR', 'East Germany', 'West Germany', 'Czechoslovakia', 'Romania', 'Bulgaria',
      'Yugoslavia', 'Poland', 'Hungary', 'Spain', 'Italy', 'France', 'Belgium',
      'Brazil', 'Argentina', 'Australia', 'New Zealand', 'Canada',
      'South Korea', 'Hong Kong', 'Taiwan',
    ]),
    manufacturer: z.string(), // references manufacturers collection
    cpu: z.string(),
    // Primary programming identity — the CPU a learner writes for first.
    cpuArchitecture: cpuArchitectures,
    // Additional programmer-facing CPU families beyond the primary: sound CPUs
    // (Mega Drive Z80), CP/M sidecars (C128 Z80), base-console hosts (32X).
    // Not listed: same-family extras (FM-7's second 6809), peripheral
    // controllers (1541, keyboard MCUs), and custom coprocessors outside the
    // enum (SPC700, Tom/Jerry, SCU DSP) until a value is added deliberately.
    secondaryCpuArchitectures: z.array(cpuArchitectures).default([]),

    // Toolchain (optional for coming-soon platforms)
    assembler: z.string().optional(),
    dialect: z.string().optional(),
    assemblerLanguage: z.enum(['6502', 'z80', 'm68k', 'ca65']).optional(),
    emulator: z.string().optional(),
    buildOutput: z.string().optional(),
    toolchainExtras: z.array(z.string()).default([]),

    // Family support surfaces — curated per-machine flags, orthogonal to `tier`
    // (198x family decision *Support is three independent surfaces, not one status* (private)). Only write the
    // key when true; absence is the queryable gap (`npm run surfaces:gaps`).
    // Bars: emu198x = an Emu198x core boots and validates this machine;
    // devReady = the end-to-end path (assemble → frame program → master media)
    // produces a runnable artefact, whatever toolchain implements it.
    emu198x: z.boolean().default(false),
    devReady: z.boolean().default(false),

    // Navigation
    navOrder: z.number(),
    // SINGLE SOURCE OF TRUTH for readiness. Everything derives from `tier`:
    // the fleet wall, the homepage band, active-vs-coming-soon, and landing-page
    // routing. Set it here and nowhere else. live = shipping; next = validated,
    // in build; planned = skeleton + subscribe; edge = strains the method
    // (vector/3D-first/add-ons); beyond = outside the curriculum's domain.
    // "active" (has a real landing page) means tier is live or next — see
    // isActivePlatform() in lib/platforms.ts.
    tier: z.enum(['live', 'next', 'planned', 'edge', 'beyond']),

    // The Vault entry that tells this system's history, when it isn't
    // systems/<slug>: one entry can cover a family (systems/oric for the Oric
    // Atmos page, systems/atari-8-bit for the Atari 800). Read by
    // `npm run systems:depth`.
    vaultEntry: z.string().regex(/^systems\/[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),

    // What the machine can do, for one named configuration. Optional: a
    // missing field is a depth gap (`npm run systems:depth`), never a guess.
    // Depth is orthogonal to `tier` and the support flags; it never sets them.
    // Keys match CAPABILITY_FIELDS (src/lib/system-capability.ts), written
    // out so the page sees their types; .strict() rejects any other key.
    capability: z.object({
      configuration: z.string().min(1),
      processor: capabilityField.optional(),
      memory: capabilityField.optional(),
      display: capabilityField.optional(),
      sound: capabilityField.optional(),
      input: capabilityField.optional(),
      storage: capabilityField.optional(),
      expansion: capabilityField.optional(),
      firmware: capabilityField.optional(),
    }).strict().optional(),
  }),
});

// One later entity in a succession — used by `name_reused_by` and
// `continued_as`. Either `ref` (a Vault entry) or `name` (a successor with no
// entry) must be present; `from`/`to` bound the period it held the name.
const successionRef = z.object({
  ref: z.string().optional(),
  name: z.string().optional(),
  from: z.number().optional(),
  to: z.number().optional(),
  note: z.string().optional(),
}).refine(s => s.ref || s.name, {
  message: 'a succession entry needs either `ref` (a Vault entry) or `name`',
});

const vault = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/vault' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    summary: z.string(),

    // Provenance, surfaced to readers at the foot of every entry.
    // These were inert frontmatter until 2026-08-25 — absent from this schema,
    // read by nothing, and therefore stripped at parse time. An entry could
    // claim anything, or nothing, and no check would notice.
    // ai_generated: was the prose machine-written?
    // reviewed:     has a person checked the claims and signed them off?
    // They are independent: most entries are true/false, and an entry can be
    // machine-written and then checked (true/true) or hand-written (false/*).
    ai_generated: z.boolean(),
    reviewed: z.boolean(),
    // Credit accepted suggestions only after contributors agree to be named.
    improvement_credits: z.array(z.string().trim().min(1)).default([]),

    category: z.enum([
      'people',
      'companies',
      'groups',        // Scene collectives, informal organisations (Fairlight, Future Crew)
      'games',
      'demos',         // Demo scene productions (Second Reality, State of the Art)
      'techniques',    // Programming and graphics techniques (raster interrupts, FLD)
      'design',        // Game design and mechanics (permadeath, fog of war)
      'technologies',  // Formats, media, processes and protection (MOD, FMV, Copylock)
      'reference',     // Reference sheets (PETSCII chart, Z80 instruction set)
      'hardware',
      'systems',
      'culture',
      'events',        // Demo parties, LAN events, conferences (Assembly, QuakeCon)
      'magazines',     // Gaming press (CRASH, ZZAP!64, Your Sinclair)
      'books',         // Books about gaming/programming
      'phenomena',     // Cultural phenomena (video game crash, bedroom coding)
      'tools',         // Development tools and engines (The Quill, SCUMM, Unity)
      'languages',     // Programming languages and dialects (Sinclair BASIC, AMOS)
      'software',      // Applications (Deluxe Paint, ProTracker, GEOS)
      'genres',        // Game genres (JRPG, roguelike, immersive sim)
      'emulators',     // Emulation software (VICE, MAME)
      'distribution',  // Software distribution methods (shareware, budget games, cover tapes)
      'communities'    // Subcultures and communities (demo scene, modding, speedrunning)
    ]),
    // Platforms can be any string - vault covers more systems than the curriculum
    platforms: z.array(z.string()).optional(),
    tags: z.array(z.string()).default([]),

    // Category-specific date fields (all optional, use null for unknown/ongoing)
    // People: birth and death years
    born: z.number().nullable().optional(),
    died: z.number().nullable().optional(),
    // Companies, groups, magazines: when it started
    founded: z.number().nullable().optional(),
    // Magazines: who published it, and when. A field rather than a line of prose,
    // because the publisher is what groups a masthead into a stable — Argus,
    // Newsfield, Future, EMAP, Ziff Davis — and a stable explains house style,
    // staff moving between titles, and why two magazines die in the same month.
    // Prose cannot be queried, and cannot be audited: 51 of 60 magazine entries
    // mentioned a publisher somewhere and 9 named none, with no way to tell which
    // without reading all sixty.
    //
    // An ARRAY, because for a long-running title the answer changes. Computer
    // Gaming World began at Golden Empire and ended at Ziff Davis; any single
    // string is wrong about one end of its life.
    //
    // `name` is the entity in the statement of publication — the thing the
    // magazine itself says publishes it. `group` is the parent or owner where the
    // magazine names one, which is a different fact and often the more revealing:
    // Compute!'s Gazette is published by COMPUTE! Publications, which is part of
    // ABC. (Note this is publisher-and-owner, not imprint: an imprint is a brand a
    // publisher issues *under*, which is a software-publishing distinction —
    // Rainbird under Telecomsoft — and does not apply cleanly to mastheads.)
    //
    // `from`/`to` are the years the arrangement is ATTESTED, not necessarily the
    // years it held. Where the corpus shows a publisher in 1981 and 1992 but does
    // not fix the handover, say so in `note` rather than inventing a date.
    publishers: z
      .array(
        z.object({
          name: z.string(),
          group: z.string().optional(),
          from: z.number().nullable().optional(),
          to: z.number().nullable().optional(),
          note: z.string().optional(),
        })
      )
      .optional(),
    // Evidence for individual facts, keyed by the frontmatter field it supports:
    //
    //   sources:
    //     founded:
    //       - ref: magazines/crash-magazine
    //         kind: magazine
    //         date: "1985-05"
    //         issue: 16
    //
    // `ref` points at the Vault entry for the publication, which makes the
    // evidence chain a relationship rather than a string — a fact links to the
    // magazine that carries it, and "which claims rest on one publication?"
    // becomes answerable. `title` covers sources with no entry of their own.
    //
    // A list, not a single value, because independent corroboration is the
    // thing worth counting: PRINCIPLES.md, "ten websites quoting one incorrect
    // source remain one incorrect source".
    //
    // `kind` describes the evidence, not its host or a verification score.
    // Participant interviews stay interviews on community sites; a later
    // participant comment is a recollection, separate from a database record.
    // See code198x/docs specifications/vault.md#participant-accounts-and-source-kinds.
    //
    // Absent means not established — never "verified". Populate as entries are
    // grounded; this is deliberately not a migration.
    sources: z.record(
      z.string(),
      z.array(z.object({
        ref: z.string().optional(),     // vault path, e.g. "magazines/crash-magazine"
        title: z.string().optional(),   // free text where no entry exists
        kind: z.enum([
          'hardware', 'software', 'source-code', 'manual', 'technical-doc',
          // A statutory register — Companies House and equivalents. Not a
          // `database`: this is the record made at the time of the event, by
          // the entity itself, rather than a later compilation about it. For an
          // incorporation or dissolution date it outranks a magazine reporting
          // the same thing, which is why it needs its own slot near the top.
          'public-record',
          'book', 'magazine', 'advertisement', 'interview', 'recollection',
          'modern-book', 'modern-article', 'database',
        ]).optional(),
        date: z.string().optional(),    // "1985-05" — a string, because partial
                                        // dates are not dates and YAML will
                                        // happily mangle them into one.
        issue: z.union([z.number(), z.string()]).optional(),
        page: z.string().optional(),
        note: z.string().optional(),
      }).refine(s => s.ref || s.title, {
        message: 'a source needs either `ref` (a Vault entry) or `title`',
      })),
    ).optional(),

    // What became of the name, and what became of the people. Two fields
    // because they are opposites, and one `successor` would collapse them:
    //
    //   name_reused_by  — the NAME went on without this entity. Ocean bought
    //                     the Imagine label in 1984 and published under it for
    //                     years; the Liverpool company was already gone.
    //   continued_as    — THIS ENTITY went on under another name. Zeppelin
    //                     became Eutechnyx and kept the same people.
    //
    // Conflating them is how "Commodore lasted until 2004" gets written.
    //
    // Dated, because names change hands repeatedly — Commodore's went to Escom,
    // then Tulip — and an undated list cannot say which era a reader is looking
    // at.
    //
    // `ref` points at a Vault entry; `name` covers successors that have none and
    // may never need one. Escom probably earns an entry. Eutechnyx may not.
    // Requiring an entry for every successor would either break the link check
    // or force stubs for companies outside this Vault's period.
    // Companies House registration, for entries that ARE a registered company.
    // Not for labels and imprints: Firebird and Rainbird were inside Telecomsoft
    // and giving them a number would attach a real identifier to the wrong
    // entity. The number is the point — names are reused constantly, and a
    // search for "Acorn Computers" returns four distinct companies.
    //
    // ⚠ A matching name and a matching year are not identification. Company
    // 01472275 is "CRL Group Ltd", incorporated 1980-01-11 — matching this
    // Vault's CRL on both, and it was CLWYD REFRIGERATION LIMITED until 2016:
    // a Conwy refrigeration business that took the name thirty-six years after
    // Clement Chambers founded the games publisher. Check
    // `previous_company_names` and the registered office against what the entry
    // says before believing any match. Both are one request away.
    //
    // ⚠ Coverage stops well short of the 1980s, and the boundary is measured
    // rather than assumed: across a 126-company sample of dissolved records the
    // earliest cessation date returned was 2010-04-27, with nothing before it.
    // A rolling retention window, not an indexing gap.
    //
    // So the era's casualties are simply absent. "Bug-Byte" returns exactly one
    // company in the whole register and "Quicksilva" one, both incorporated
    // after 1996; Ultimate, Denton Designs and Gargoyle Games return no
    // plausible pre-1996 candidate at all. The public web search hits the same
    // register, so searching by hand finds no more than this does.
    //
    // What survives is companies that lasted. For everything that died in the
    // eighties the period press remains the only witness — which is what the
    // reference library is for.
    company_number: z.string().optional(),

    name_reused_by: z.array(successionRef).optional(),
    continued_as: z.array(successionRef).optional(),

    // Games: release year
    released: z.number().nullable().optional(),
    // Techniques: when originated and deprecated (if applicable)
    originated: z.number().nullable().optional(),
    deprecated: z.number().nullable().optional(),
    // Culture, phenomena, events, communities: when it started
    emerged: z.number().nullable().optional(),
    // These dates bound THE ENTITY THIS ENTRY IS ABOUT, not the name it traded
    // under. Names outlive companies and get picked up by unrelated buyers:
    // Commodore was liquidated in 1994 and the name sold on afterwards;
    // `imagine-software` ended in 1984 and Ocean bought the label and kept
    // publishing under it. In both cases `ended` is the year the entity stopped,
    // and what happened to the name afterwards is a separate fact about a
    // separate entity. Setting `ended: 2004` for Commodore because something
    // called Commodore existed then would merge two companies into one.
    //
    // The reverse case — same people, new name, as Zeppelin became Eutechnyx —
    // is also an ending for this entity, with `ended_as: renamed`.
    //
    // The universal end date, whatever the category. Replaced `dissolved` in
    // 2026-08: of the 92 company entries carrying a dissolution year, 39% record
    // an acquisition, 9% an absorption or rename, and 18% nothing the body
    // supports. `dissolved` named one ending and was applied to four, and it
    // rendered as "Active: 1984–1988" — asserting a company stopped when it had
    // often been bought and carried on.
    ended: z.number().nullable().optional(),
    // How it ended, where the sources establish it. Optional on purpose: a date
    // without a mechanism is the common case and the honest one.
    ended_as: z.enum([
      'acquired',    // bought; the entity continued under new ownership
      'absorbed',    // folded into the parent, identity gone
      'renamed',     // continuous operation under a new name
      'dissolved',   // wound up deliberately
      'liquidated',  // wound up by insolvency — receivership, administration
      'ceased',      // stopped trading, mechanism unrecorded
    ]).optional(),
    // Hardware/Systems: introduction and discontinuation
    introduced: z.number().nullable().optional(),
    discontinued: z.number().nullable().optional(),
  }),
});

const patterns = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/patterns' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    platform: z.enum([
      'commodore-64',
      'sinclair-zx-spectrum',
      'commodore-amiga',
      'nintendo-nes',
      'bbc-micro',
      'acorn-electron',
      'sega-master-system',
      'sega-game-gear',
      'sega-sg-1000',
      'acorn-atom',
      'amstrad-cpc',
      'atari-800',
      'commodore-pet',
      'commodore-vic-20',
      'dragon-32',
      'mattel-aquarius',
      'msx',
      'oric-atmos',
      'spectravideo-svi-328',
      'atari-2600',
      'atari-5200',
      'atari-7800',
      'jupiter-ace',
      'sinclair-zx80',
      'sinclair-zx81',
      'colecovision',
      'sord-m5',
      'memotech-mtx',
      'tatung-einstein',
      'game-boy',
      'cross-platform'
    ]),
    category: z.enum([
      'rendering',
      'input',
      'audio',
      'physics',
      'ai',
      'framework'
    ]),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    taught_in: z.string().optional(),
    tags: z.array(z.string()).default([]),
    evolution: z.object({
      previous: z.string().nullable(),
      next: z.string().nullable(),
    }).optional(),
    related: z.object({
      patterns: z.array(z.string()).default([]),
      vault: z.array(z.string()).default([]),
    }).optional(),
  }),
});

const timeline = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/timeline' }),
  schema: z.object({
    title: z.string(),
    year: z.number(),
    month: z.number().optional(),
    day: z.number().optional(),
    category: z.enum(['politics', 'culture', 'technology', 'economics', 'science']),
    summary: z.string(),
  }),
});

// Pattern library categories (rendering, input, audio, etc.)
const patternCategories = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/pattern-categories' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    icon: z.string(), // Lucide icon name
    order: z.number(),
  }),
});

// Pattern library difficulty levels
const patternDifficulties = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/pattern-difficulties' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    icon: z.string(), // Lucide icon name
    color: z.string(), // CSS color or variable
    order: z.number(),
  }),
});

// Manufacturers - companies that made the platforms
const manufacturers = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/manufacturers' }),
  schema: z.object({
    name: z.string(),
    shortName: z.string(),
    country: z.string(),
    city: z.string(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
    founded: z.number(),
    defunct: z.number().optional(),
    color: z.string().optional(),
  }),
});

// CPU architectures - groupings for the systems page
const architectures = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/architectures' }),
  schema: z.object({
    name: z.string(),
    shortName: z.string(),
    description: z.string(),
    era: z.enum(['early', 'classic-8bit', '16bit', '32bit', 'later']),
    bits: z.enum(['8', '12', '16', '18', '32', '36', '64', '128']),
    order: z.number(),
  }),
});

// Vault categories (systems, hardware, people, etc.)
const vaultCategories = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/vault-categories' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    icon: z.string(), // Lucide icon name or emoji
    color: z.string(), // CSS color for category accent
    order: z.number(),
  }),
});

// A dependency edge. A bare string is a structural reference with no thread —
// used by the seam edges between sections and tracks. The object form carries
// the thread it belongs to and why it is needed, and is what a game-to-game
// edge uses. See docs/website.md#content-and-navigation
const routeRef = z.union([
  z.string(),
  z.object({
    module: z.string(),
    thread: z.string().optional(),
    why: z.string().optional(),
  }),
]);

// Curriculum catalogue: either a platform track (platform + track) or a
// cross-platform section (section). Never both — a section has no language
// track, and its content sits one level shallower on disk.
const modules = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/modules' }),
  schema: z.object({
    platform: z.string().optional(),
    track: z.enum(['assembly', 'basic', 'amos', 'blitz', 'machine']).optional(),
    section: z.enum(['foundations', 'craft']).optional(),
    // Thematic groups a section page renders its modules under, in this
    // order. Ten modules on one shelf read as a syllabus; three headed groups
    // read as a shelf. A module names its group; one with none is listed
    // after the groups. See docs/specifications/curriculum.md
    groups: z.array(z.object({
      slug: z.string(),
      name: z.string(),
      strap: z.string(),
    })).optional(),
    modules: z.array(z.object({
      number: z.number(),
      slug: z.string(),
      name: z.string(),
      group: z.string().optional(),
      // What sort of module: a buildable game, a teaching module (the Primer),
      // an interval, or a course. A course's stages live in src/courses, not in
      // the units collection; the catalogue only says where it sits in the
      // track. A game can be taught by several modules (revisits) —
      // `game` ties them together, `pass` orders them. See code198x/docs
      // specifications/curriculum.md ("Guided development and multiple entry points").
      kind: z.enum(['game', 'teaching', 'interval', 'course']).default('game'),
      game: z.string().optional(),
      pass: z.number().optional(),
      tagline: z.string(),
      skills: z.array(z.string()),
      status: z.enum(['in-progress', 'coming-soon', 'complete']),
      thumbnail: z.string().optional(),
      phase: z.string().optional(),
      requires: z.array(routeRef).default([]),
      suggests: z.array(routeRef).default([]),
    })),
  }).refine(
    (d) => d.section != null
      ? d.platform == null && d.track == null
      : d.platform != null && d.track != null,
    { message: 'A catalogue needs either section, or both platform and track — never both and never neither.' },
  ),
});

// Unit details for each game - phases and individual unit information
const units = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/units' }),
  schema: z.object({
    platform: z.string(),
    track: z.enum(['assembly', 'basic', 'amos', 'blitz', 'machine']),
    moduleSlug: z.string(),
    phases: z.array(z.object({
      name: z.string(),
      description: z.string(),
      hours: z.string(), // e.g., "16-24"
      start: z.number(),
      end: z.number(),
    })),
    units: z.array(z.object({
      number: z.number(),
      slug: z.string().regex(/^unit-[a-z0-9-]+$/).optional(),
      title: z.string(),
      available: z.boolean().default(false),
      description: z.string().optional(),
      thumbnail: z.string().optional(),
    })),
  }),
});

// MDX page collections — migrated from src/pages/ file-based routing
// Computed fields (layout, prevLesson, nextLesson, totalUnits, system, gameName)
// are derived at render time from the entry's ID path in [...slug].astro

const unitPages = defineCollection({
  loader: glob({ pattern: '**/unit-*.mdx', base: 'src/content/curriculum' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    pubDate: z.coerce.date().optional(),
    // Preserve an existing feed identity when a lesson moves.
    feedPath: z.string().startsWith('/').optional(),
    game: z.number(),
    unit: z.number(),
    inlinePlayer: z.boolean().default(false),
    runItPlaced: z.boolean().optional(),
    sequence: z.string().optional(),
    tags: z.array(z.string()).default([]),
    status: z.string().optional(),
    heroImage: z.string().optional(),
    // Pages this lesson would link to for depth but can't yet: a Vault entry
    // still awaiting review (`category/slug`) or a Vault candidate (`VC-0123`).
    // The content factory ranks the Vault queue by these, and
    // check-lesson-wants.mjs fails once a wanted entry is reviewed, so the
    // want becomes a link. See code198x/docs vault-candidates.md.
    wants: z.array(z.string().regex(/^(?:[a-z0-9-]+\/[a-z0-9-]+|VC-[0-9]{4,})$/)).default([]),
  }),
});

// A course: a module of kind `course` whose checked stages each have a page,
// addressed by stable id. One course.yaml per course, beside its stage pages,
// under src/content/courses/<system>/<track>/<course>/. See code198x/docs
// specifications/course.md ("Where a course lives") and
// docs/plans/2026-12-08-course-pages.md.
const stableId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
// The family-wide skill branches (code198x/docs specifications/skill-branches.toml).
// A course's index draws each stage's skill on its branch, an informal view of
// the skill tree.
const skillBranch = z.enum(['moving', 'drawing', 'world', 'data', 'rules', 'input', 'numbers', 'words', 'minds', 'sound', 'time', 'interfaces', 'system', 'beyond']);
const courses = defineCollection({
  loader: glob({ pattern: '**/course.yaml', base: 'src/content/courses' }),
  schema: z.object({
    title: z.string(),
    strap: z.string(),
    // The course's skill-tree production id, which progress is stored under.
    tree: z.string(),
    // A draft course builds only in development, at <slug>-draft, so it can
    // sit beside a published module it will replace.
    draft: z.boolean().default(false),
    arcs: z.array(z.object({
      id: stableId,
      name: z.string(),
      strap: z.string(),
      // What the arc's finished program looks like: a capture under public/,
      // made from a listing under src/courses/ (see the course's pictures folder).
      picture: z.string().startsWith('/').optional(),
    })).default([]),
    stages: z.array(z.object({
      id: stableId,
      title: z.string(),
      arc: stableId.optional(),
      // The skill the stage adds, in a learner's words, and the branch it grows.
      skill: z.string(),
      branch: skillBranch,
      // A planned stage is listed, greyed, but has no page or check yet.
      planned: z.boolean().default(false),
      // The folder under src/courses/ holding the stage's check and fixtures.
      check: z.string().optional(),
    }).refine((stage) => stage.planned || stage.check !== undefined, { message: 'A stage that isn\'t planned needs its check folder.' })).min(1),
    // The game, demo or tool the course feeds, shown where its skills lead.
    leadsTo: z.object({
      title: z.string(),
      strap: z.string(),
      picture: z.string().startsWith('/').optional(),
      href: z.string().startsWith('/').optional(),
    }).optional(),
  }).refine((course) => new Set(course.stages.map((stage) => stage.id)).size === course.stages.length,
    { message: 'Two stages share an id; a stage id must be unique within its course.' })
    .refine((course) => course.stages.every((stage) => (course.arcs.length === 0) === (stage.arc === undefined)
      && (stage.arc === undefined || course.arcs.some((arc) => arc.id === stage.arc))),
    { message: 'In a course with arcs every stage names one of them; in a course without, none does.' }),
});

// A stage's page: the explanation before its challenge. The challenge itself,
// with its "Show me" answer, comes from the course's stage list.
const courseStagePages = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/courses' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    // Why the reference answer works, shown by "Show me". Inline markdown.
    answer: z.string(),
  }),
});

const modulePages = defineCollection({
  loader: glob({ pattern: '**/index.mdx', base: 'src/content/curriculum' }),
  schema: z.object({
    title: z.string(),
    presentation: z.enum(['classic', 'house']).default('classic'),
    entryAdvice: z.object({ message: z.string(), label: z.string(), href: z.string().startsWith('/') }).optional(),
    plannedTopicsNote: z.string().optional(),
    plannedTopics: z.array(z.object({
      title: z.string(),
      description: z.string(),
    })).default([]),
    sequences: z.array(z.object({
      name: z.string(),
      description: z.string(),
      format: z.string(),
    })).default([]),
    description: z.string().optional(),
    status: z.enum(['in-progress', 'coming-soon', 'complete']).optional(),
    game: z.number().optional(),
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    heroCaption: z.string().optional(),
    estimatedTime: z.string().optional(),
    units: z.array(z.object({
      number: z.number(),
      title: z.string(),
      available: z.boolean().default(false),
    })).default([]),
  }),
});

const gettingStartedPages = defineCollection({
  loader: glob({ pattern: '**/getting-started.mdx', base: 'src/content/curriculum' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    systemSlug: z.string().optional(),
    accentColor: z.string().optional(),
  }),
});

// From the Metal — short essays that reframe modern programming advice by
// dropping down to a vintage CPU where the cost is visible. One MDX per article;
// the per-article `accent` is a topic-coded hue (deliberately beyond the four
// brand colours). See docs/work.md.
const fromTheMetal = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/from-the-metal' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),       // meta description
    lede: z.string(),              // on-page opening paragraph
    kicker: z.string(),            // label, sentence case, e.g. "Performance · What's underneath"
    pubDate: z.coerce.date(),
    cpu: z.string(),               // "6502" | "Z80" | "68000" | "6502 vs 68000"
    category: z.string(),          // PERFORMANCE, ARITHMETIC, …
    accent: z.string(),            // topic-coded hex
    order: z.number(),             // hub sort order
    audiences: z.array(z.string()).default([]),
    teaser: z.string(),            // hub card body
  }),
});

// Field Notes — first-person narrative dev-diary: the bugs, wrong turns, and
// lessons from building the curriculum + emulator. Site-canonical (the Substack
// mirrors and links back). Per-post accent is platform-tied.
const fieldNotes = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/field-notes' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),       // meta description
    dek: z.string(),               // italic standfirst under the title
    kicker: z.string(),            // label, sentence case, e.g. "Field notes · Amiga"
    pubDate: z.coerce.date(),
    accent: z.string(),            // per-post hex (platform-tied)
    order: z.number(),             // arc sort order
    teaser: z.string(),            // hub card body
    draft: z.boolean().default(false), // hidden everywhere until finished — never auto-publishes
  }),
});

// What's New — the project changelog. Each entry is a short page of its own: a
// screenshot, a paragraph or two, and a link to the thing that shipped. Kept
// deliberately light — the long story of building it belongs in Field Notes,
// which an update can link to. The `summary` feeds the homepage/hub cards and
// the RSS teaser; the MDX body is the post.
const updates = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: 'src/content/updates' }),
  schema: z.object({
    title: z.string(),
    pubDate: z.coerce.date(),
    summary: z.string(),               // card + RSS teaser (one or two sentences)
    accent: z.string().optional(),     // platform-tied hex; falls back to house
    href: z.string().optional(),       // the "see it" target — the game/thing
    linkText: z.string().default('See it'),
    heroImage: z.string().optional(),  // /images/… screenshot shown at the top
    heroAlt: z.string().optional(),
    heroCaption: z.string().optional(),
    estimatedTime: z.string().optional(),
    // Structured tags for filtering when the changelog grows. No UI yet — this
    // is just the metadata, recorded per entry now so it never has to be
    // back-filled across dozens of old posts. `platform` holds the canonical
    // system slug(s) an update is about; a cross-cutting milestone leaves it
    // empty. `type` is the kind of update.
    platform: z.array(z.string()).default([]),
    type: z.enum(['game', 'fix', 'tooling', 'milestone']).optional(),
    draft: z.boolean().default(false), // never auto-publishes
  }),
});

// ---------------------------------------------------------------------------
// Game catalogue: the games Code198x plans, builds and teaches, one per system.
//
// The point is identity, not filing: a game is described along enough axes
// (genre mix, segments, verbs, theme, the hardware it shows off) that two
// near-identical games on one machine or family can be found by a script
// rather than by memory. `scripts/check-catalogue.mjs` resolves every id
// below against the other collections and reports near-duplicates; the pure
// logic lives in src/lib/catalogue.ts.
//
// IDs are plain strings, checked by the script, as the curriculum routes are.
// Method: Code198x docs/198x-game-concepts.md (premise, two pulls, an arc,
// machine fit; small/middle/capstone; early/peak/late).
// ---------------------------------------------------------------------------

const catalogueSlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a date as YYYY-MM-DD');

// A dated check, and what it was checked with. `with` names the tool and
// version (an Emu198x build, Asm198x); `against` names the source. Long-standing
// references and emulators can be wrong, so record which was used.
const catalogueCheck = z.object({
  on: isoDate,
  with: z.string().min(1).optional(),
  against: z.string().min(1).optional(),
  note: z.string().optional(),
}).strict();

const catalogueStatus = z.enum(['idea', 'designed', 'prototype', 'complete', 'published', 'retired']);

// The vocabularies share one shape: a flat list with optional parent.
const catalogueTerm = z.object({
  id: catalogueSlug,
  name: z.string(),
  broader: catalogueSlug.optional(),
  vault: z.string().regex(/^[a-z-]+\/[a-z0-9-]+$/).optional(),
  description: z.string().optional(),
}).strict();

const catalogueGenres = defineCollection({
  loader: file('src/content/catalogue/genres.yaml'),
  // Genres come from the genre coverage matrix: `group` is its family column,
  // `design` its elementary design, `classics` and `keep` its classics sheet.
  schema: catalogueTerm.extend({
    group: z.string().optional(),
    design: z.string().optional(),
    classics: z.string().optional(),
    keep: z.string().optional(),
  }),
});
const catalogueVerbs = defineCollection({
  loader: file('src/content/catalogue/verbs.yaml'),
  schema: catalogueTerm,
});
const catalogueThemes = defineCollection({
  loader: file('src/content/catalogue/themes.yaml'),
  schema: catalogueTerm,
});
const catalogueFeatures = defineCollection({
  loader: file('src/content/catalogue/features.yaml'),
  schema: catalogueTerm.extend({ system: z.string() }),
});
const catalogueFamilies = defineCollection({
  loader: file('src/content/catalogue/families.yaml'),
  schema: z.object({
    id: catalogueSlug,
    name: z.string(),
    systems: z.array(z.string()).min(2),
    note: z.string(),
  }).strict(),
});
const catalogueRosetta = defineCollection({
  loader: file('src/content/catalogue/rosetta.yaml'),
  schema: z.object({
    id: catalogueSlug,
    name: z.string(),
    purpose: z.string(),
  }).strict(),
});

const catalogueGames = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/catalogue/games' }),
  // An idea can be rough: title, system, kind and primary genre. From
  // `designed` on, the whole concept method and the identity axes are required,
  // because that is when uniqueness has to be checkable.
  schema: z.object({
    title: z.string(),
    system: z.string(),                       // systems collection id
    kind: z.enum(['signature', 'rosetta']),   // signature: unique to this machine
    rosetta: catalogueSlug.optional(),        // rosetta set id, for kind: rosetta
    status: catalogueStatus,
    alternatives: z.array(z.string()).default([]),  // other systems it would suit

    // The concept method (Code198x docs/198x-game-concepts.md).
    premise: z.string().optional(),           // a situation and a role for the player
    pulls: z.string().optional(),             // the two systems competing for attention
    arc: z.string().optional(),               // what changes over a session or campaign
    machineFit: z.string().optional(),        // what the machine does that the game needs
    hook: z.string().optional(),              // one sentence: why play this over similar games
    size: z.enum(['small', 'middle', 'capstone']).optional(),
    era: z.enum(['early', 'peak', 'late', 'today']).optional(),
    eraNote: z.string().optional(),
    track: z.enum(['basic', 'assembly', 'either', 'amos', 'blitz']).optional(),
    teaches: z.array(z.string()).default([]), // tree techniques, as the concept names them
    risks: z.string().optional(),

    // Period context, for reviews: the year it is pitched as released, and price.
    year: z.number().int().min(1960).max(2010).optional(),
    price: z.enum(['budget', 'mid-price', 'full-price']).optional(),

    // Identity axes. Genres, verbs, themes and features are vocabulary ids.
    genre: catalogueSlug,                     // primary genre: the most specific that fits
    blends: z.array(catalogueSlug).default([]),
    verbs: z.array(catalogueSlug).default([]),
    themes: z.array(catalogueSlug).default([]),
    showcases: z.array(catalogueSlug).default([]),
    constraintMechanic: z.string().optional(),

    // Segments: minigames, puzzles, modes and genre sections. Each must say
    // how it improves the whole game; one that can't should be cut.
    segments: z.array(z.object({
      name: z.string(),
      role: z.enum(['core', 'minigame', 'puzzle', 'mode', 'interlude']),
      genre: catalogueSlug,
      verbs: z.array(catalogueSlug).default([]),
      addsDepth: z.string().min(1),
    }).strict()).default([]),

    patterns: z.array(z.string()).default([]),       // Pattern Library ids
    module: z.string().optional(),                   // modules `game` slug, once it is taught

    // Games ours honours. `vault` is a Vault games entry; otherwise `title`,
    // and the check script lists it as a Vault candidate. `aspect` is the
    // design lesson honoured, never assets, names or layouts.
    inspirations: z.array(z.object({
      vault: z.string().regex(/^games\/[a-z0-9-]+$/).optional(),
      title: z.string().optional(),
      sources: z.array(z.string()).default([]),
      aspect: z.string(),
      differs: z.string().optional(),
      closeness: z.enum(['influence', 'strong', 'too-close']),
      intended: z.boolean(),
    }).strict().refine((i) => i.vault || i.title, {
      message: 'an inspiration needs a Vault games entry or a title',
    })).default([]),

    checks: z.object({
      platformFit: catalogueCheck.optional(),
      uniqueness: catalogueCheck.optional(),
      design: catalogueCheck.optional(),
      art: catalogueCheck.optional(),
      audio: catalogueCheck.optional(),
      period: catalogueCheck.optional(),
    }).strict().default({}),

    source: z.string().optional(),            // where the concept was first written down
    toReview: z.array(z.string()).default([]),// fields drafted by migration, awaiting a person
    notes: z.string().optional(),
  }).strict()
    .refine((g) => ['idea', 'retired'].includes(g.status)
      || (g.premise && g.pulls && g.arc && g.machineFit && g.hook && g.size && g.era && g.track
        && g.verbs.length > 0 && g.themes.length > 0), {
      message: 'past idea, a game needs premise, pulls, arc, machineFit, hook, size, era, track, verbs and themes',
    })
    .refine((g) => ['idea', 'retired'].includes(g.status) || g.kind !== 'signature' || g.showcases.length > 0, {
      message: 'past idea, a signature game must showcase at least one hardware feature',
    })
    .refine((g) => ['idea', 'retired'].includes(g.status) || g.inspirations.every((i) => i.differs), {
      message: 'past idea, every inspiration says how this game differs',
    })
    .refine((g) => ['idea', 'retired'].includes(g.status) || g.toReview.length === 0, {
      message: 'fields drafted by migration must be reviewed before a game moves past idea',
    })
    .refine((g) => (g.kind === 'rosetta') === (g.rosetta != null), {
      message: 'rosetta games need a rosetta set, and only rosetta games have one',
    })
    .refine((g) => !g.blends.includes(g.genre), {
      message: 'blends list genres beyond the primary one',
    })
    .refine((g) => g.status !== 'published'
      || ['platformFit', 'uniqueness', 'design', 'art', 'audio'].every((k) => g.checks[k as keyof typeof g.checks]), {
      message: 'a published game needs dated platform fit, uniqueness, design, art and audio checks',
    })
    .refine((g) => g.inspirations.every((i) => i.closeness !== 'too-close') || ['idea', 'retired'].includes(g.status), {
      message: 'a game marked too close to an inspiration cannot move past idea until it changes',
    }),
});

// Slices: the runnable development sequence, one entry per slice. Each slice
// builds and runs on its own and teaches one technique; order is advice.
// A slice can serve several games, or none (a technique-only lesson).
const catalogueSlices = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/catalogue/slices' }),
  schema: z.object({
    title: z.string(),
    system: z.string(),
    status: catalogueStatus,
    teaches: z.array(z.string()).min(1),      // Pattern Library ids or curriculum skills
    demonstrates: z.string().min(1),          // what the learner sees or hears when it runs
    games: z.array(z.string()).default([]),   // catalogue game ids
    buildsOn: z.array(z.string()).default([]),// slice ids; advice only
    order: z.number().int().positive().optional(),
    source: z.string().optional(),            // code-samples path
    run: catalogueCheck.optional(),           // last built from clean and run
  }).strict()
    .refine((s) => !['complete', 'published'].includes(s.status) || (s.source && s.run?.with), {
      message: 'a complete slice needs a source path and a dated run with the tool used',
    }),
});

// Genre fit: how well each genre suits a system, and why. The reason is the
// teaching content. Unverified rows are allowed and reported.
const catalogueGenreFit = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: 'src/content/catalogue/genre-fit' }),
  schema: z.object({
    system: z.string(),
    fits: z.array(z.object({
      genre: catalogueSlug,
      level: z.enum(['natural', 'workable', 'challenging', 'impractical']),
      reason: z.string().min(1).optional(),   // the matrix rates without reasons; add them as checked
      patterns: z.array(z.string()).default([]),
      verified: catalogueCheck.optional()
        .refine((v) => !v || v.with || v.against, 'a verified fit names the tool or source used'),
    }).strict()),
    blends: z.array(z.object({
      genres: z.array(catalogueSlug).min(2),
      why: z.string(),
    }).strict()).default([]),
    notes: z.string().optional(),            // the matrix's coverage notes for the system
    capstones: z.string().optional(),        // the matrix's signature capstones
    source: z.string().optional(),
  }).strict(),
});

export const collections = {
  systems,
  updates,
  manufacturers,
  architectures,
  vault,
  patterns,
  timeline,
  'from-the-metal': fromTheMetal,
  'field-notes': fieldNotes,
  modules,
  units,
  'pattern-categories': patternCategories,
  'pattern-difficulties': patternDifficulties,
  'vault-categories': vaultCategories,
  'unit-pages': unitPages,
  'module-pages': modulePages,
  courses,
  'course-stage-pages': courseStagePages,
  'getting-started-pages': gettingStartedPages,
  'catalogue-games': catalogueGames,
  'catalogue-slices': catalogueSlices,
  'catalogue-genre-fit': catalogueGenreFit,
  'catalogue-genres': catalogueGenres,
  'catalogue-verbs': catalogueVerbs,
  'catalogue-themes': catalogueThemes,
  'catalogue-features': catalogueFeatures,
  'catalogue-families': catalogueFamilies,
  'catalogue-rosetta': catalogueRosetta,
};
