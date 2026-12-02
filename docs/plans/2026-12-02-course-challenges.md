# Checked challenges for courses

Status: agreed 2 December 2026; under way. This is step 4 of the docs [course pilot](https://github.com/code198x/docs/blob/main/plans/2026-12-01-course-pilot.md). It follows the [course specification](https://github.com/code198x/docs/blob/main/specifications/course.md). Step 4b, the BASIC checker, follows in its own change.

## Decisions

- **A check is code.** Each stage has a small TypeScript check built from shared helpers, with every message written by hand. The owner chose this over declarative data on 2 December 2026.
- **The check runs on its own machine.** "Check my program" assembles the learner's source and runs it on a headless Spectrum for a fixed number of frames, then reads the result. The visible machine is left alone. CI runs the same code on the same emulator, so the page and the tests can't disagree.
  - The hidden run sees only what the program does unaided: nothing the learner types or plays on the visible machine reaches it. No pilot stage needs input. When one does, such as a design course's scripted play, a check's `run` gains scripted key presses on the same hidden machine.
- **Fixtures sit beside each check.** `start.asm` is what the editor opens with, and must not pass already. `reference.asm` and `alternative.asm` must pass. Each `wrong-*.asm` must fail, and its first line, `; expect: <words>`, names words its failure message must contain. One test finds every check and runs all its fixtures, and it fails if it finds no checks.
- **Progress is per stage, keyed by tree ids.** It's stored under the course's skill-tree id and the stage's id in `localStorage` (`code198x-courses`, version 1), with export and import. Every storage access is guarded, so a page works with storage blocked.
- **A dev-only preview stage proves the component.** No course is agreed yet, so the component is shown on a `catalogue/` preview page that production builds leave out, like the other catalogue previews.

## Tasks

1. `src/lib/course-check.ts`: `check()`, `pass()`, `fail()`, `hex()`, and the machine view a check reads: bytes, symbols, screen text, attributes, the border colour and registers. Verified by unit tests on a stub machine.
2. `src/lib/course-run.ts`: assemble a source with `@asm198x/z80`, run it on a headless Spectrum for the check's frames, and apply the check. It works in the browser and in Node. Verified by the fixture test in task 4.
3. `src/courses/sinclair-zx-spectrum/preview/border/`: the preview stage's check and its fixtures (make the border green).
4. `src/lib/course-checks.test.ts`: finds every `src/courses/**/check.ts`, then runs reference, alternative and every wrong fixture. Verified by breaking the preview check and watching the test fail.
5. `src/lib/course-progress.ts`: versioned storage, stage states (passed, shown, skipped), export and import. Verified by unit tests, including blocked storage and a bad import file.
6. `src/components/CourseStage.astro`: wraps `AssembleAndRun`, adding "Check my program", a result announced to screen readers, "Show me" and "Move on". Verified by Playwright on the preview page: a wrong program fails with its message, a right one passes, "Show me" fills the editor, "Move on" records a skip, and progress survives a reload.
7. `src/pages/catalogue/course-stage/[...preview].astro`: the dev-only preview, with `CourseProgressFile.astro` to save progress to a file and load it again.

## Checks before the pull request

`npm run check`, the new Playwright spec, and a look at the preview page at narrow and wide widths with the keyboard only.
