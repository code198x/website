# Game catalogue

The games Code198x plans, builds and teaches, described closely enough that a script can
tell when two of them are too alike. Schemas are in `src/content.config.ts` (search for
"Game catalogue"); the logic is in `src/lib/catalogue.ts`.

| Path | Collection | One entry is |
|---|---|---|
| `games/<system>/<slug>.yaml` | `catalogue-games` | a game on one system |
| `slices/<system>/<slug>.yaml` | `catalogue-slices` | a runnable slice that teaches one technique |
| `genre-fit/<system>.yaml` | `catalogue-genre-fit` | how well each genre suits a system, and why |
| `genres.yaml`, `verbs.yaml`, `themes.yaml`, `features.yaml` | `catalogue-*` | vocabulary the games use |
| `families.yaml` | `catalogue-families` | systems close enough that games on them can feel alike |
| `rosetta.yaml` | `catalogue-rosetta` | a design deliberately built on many systems for comparison |

## Rules the schema enforces

An **idea** can be rough: a title, system, kind and primary genre are enough. From
**designed** onwards a game needs the whole concept method (premise, pulls, arc, machine fit,
hook, size, era, track), at least one verb and theme, and:

- a signature game shows off at least one of its own system's features;
- every inspiration says how ours differs;
- nothing is left in `toReview` (fields drafted by migration, awaiting a person).

At any status:

- A Rosetta game belongs to a Rosetta set, and only Rosetta games have one.
- Every segment (minigame, puzzle, mode, interlude, extra core section) says how it adds depth.
- An inspiration links a Vault games entry or names a title. Titles with no Vault entry are
  listed by `catalogue:coverage` as Vault candidates. A game marked too close to an
  inspiration stays an idea until it changes.
- A published game has dated platform-fit, uniqueness, design, art and audio checks.
- A complete slice has a source path and a dated run naming the tool used.
- A verified genre-fit row names the tool or source used. Rows can be rated without a reason
  (the matrix gives none); the coverage report counts those still to explain.

## Where the data came from

The first entries were migrated on 2026-12-07 from the 198x game concepts working document
(the Spectrum concepts, the BASIC and Z80 cycle games and those held for other machines) and the
genre coverage matrix (its genres, classics, ratings, system notes and Games sheet). Verbs and
themes for the concepts document's games were drafted during migration and are marked in
`toReview`. The Spectrum Next productions sit under `games/zx-spectrum-next/`; each Next edition copies its
classic's premise, pulls and arc and says so in `notes`. Not migrated: tools and demos (Graph
Paper, Two Voices, Clash, Sketchbook), Ten Lines, and the matrix's Spectrum-lead concepts that the
concepts document's clean sweep replaced.

## Checks

```sh
npm run catalogue:check      # unresolved ids are errors; near-duplicates are warnings
npm run catalogue:coverage   # open genres, unshowcased features, untaught games, overused verbs and themes
node scripts/check-catalogue.mjs --strict   # too-close pairs fail too
```

Two games conflict when they share a system or family and match on enough of: primary-genre
root, a verb, a theme, a showcased feature, and two or more genres across their full mix.
Four matches is too close; three is close. Same genre alone is fine. Rosetta set members
and retired games are exempt.
