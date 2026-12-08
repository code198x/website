# Course pages

Status: in progress, 8 December 2026. Tasks 1–3 built the same day: the `courses` and `course-stage-pages` collections, `src/pages/systems/[system]/[track]/[course]/[...stage].astro`, `CourseIndex.astro`, and Meet BASIC's first two arcs as a draft at `meet-basic-draft`, covered by `tests/course-pages.spec.ts`. Task 6 is done for Meet BASIC. The owner decided the structure the same day; it is recorded in the docs repo's [course specification](https://github.com/code198x/docs/blob/proposal/meet-basic-fresh/specifications/course.md#where-a-course-lives) and `website.md`. This plan builds it. Meet BASIC is the first course to use it; the sprite course follows.

## Decisions

- **A course is a module of kind `course`** in the track's ordered catalogue (`src/content/modules/<system>/<track>.yaml`), between the games it feeds.
- **One page per stage,** with one live machine, addressed by the stage's stable id: `/systems/{system}/{track}/{course}/{stage}/`, or `/systems/{system}/{track}/{course}/{arc}/{stage}/` for an opening module's arcs.
- **Arcs group an opening module's stages:** Meet BASIC is one course with four arcs, not four courses.
- **The course index** lists arcs and stages, shows each stage's stored progress, and links the test-out route.
- **Games keep their `unit-NN` units.**

## Tasks

1. **Schema.** `modules` accepts `kind: course`. A new `courses` collection, `src/content/courses/<system>/<track>/<course>.yaml`, records the course's tree id (`basic/meet-basic-rewritten`), its arcs (id, name, strap) and its stages in order (id, title, arc, and the check folder under `src/courses/`). The build fails if a stage's check folder, `check.ts` or start program is missing, or if two stages share an id. *Verified by* schema tests with a missing folder and a duplicate id.
2. **Stage pages.** Authored MDX beside the course file, `src/content/courses/<system>/<track>/<course>/<stage>.mdx`: what we are doing and why, and the explanation, with the "Show me" answer in its frontmatter; the route adds `CourseStage`. (Kept out of `src/content/curriculum/`, whose collections match file names by pattern.) Neighbours (previous and next stage, across arcs) are derived from the course's order. *Verified by* a page for each stage of the first arc, and links that follow the order.
3. **The course index.** The module's index page lists arcs with their straps and stages, with each stage's state read from `code198x-courses` in the browser (passed, shown, skipped, not started) and a start-or-continue link. It works with storage blocked, showing no states. *Verified by* Playwright: pass a stage, return to the index, see it marked.
4. **Test out.** `/systems/{system}/{track}/{course}/test-out/` lists every stage's challenge without its explanation, one machine running at a time; passing them all marks the course passed, as the specification says. *Verified by* Playwright on a two-stage fixture course.
5. **Track pages.** The track landing and curriculum views show a course with its kind and arc count, derived from the catalogue. *Verified by* `npm run check:content`.
6. **The preview page.** Once Meet BASIC's first arc has pages, its sections leave the dev-only preview; the sprite course's leave when its pages exist. The two parts-proving stages stay.
7. **Publishing Meet BASIC.** The rewritten course replaces the published fifteen-unit Meet BASIC only when all its arcs are built and checked, with each old `unit-NN` address redirected to the stage nearest its idea, as the course brief maps them. Until then its pages build only in development, as the preview does. *Verified by* `npm run check:release` and the redirect tests.

## Order

Tasks 1 to 3 first, with Hello, Spectrum as the first arc to get pages, so the owner can review a real course page before the rest follow. Task 4 next, then 5 and 6. Task 7 waits for Bust and Keep Moving, which wait for the checker's held keys and beeper (#1507).
