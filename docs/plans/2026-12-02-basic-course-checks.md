# Checked challenges for BASIC

Status: agreed 2 December 2026; built, in review. This is step 4b of the docs [course pilot](https://github.com/code198x/docs/blob/main/plans/2026-12-01-course-pilot.md). It extends the assembly stages from [Checked challenges for courses](2026-12-02-course-challenges.md) (website#1472) to Sinclair BASIC.

## Decisions

- **The same stage, in the same panes.** The owner chose this on 2 December 2026 over keeping the BASIC lessons' pop-up machine. The listing sits on the left with Run and check, Show me and Skip under it. A live Spectrum sits on the right, inline, with the verdict under it.
- **Same checks, same machine view.** A BASIC check is a `check.ts` like an assembly one, marked `language: 'basic'`. It reads the same machine view, plus two BASIC readings:
  - `variable(name)`: a variable's value, read from the ROM's variables area (`VARS`), in the layout the Spectrum manual gives.
  - `report()`: the report the program stopped with, read from `ERR_NR` and the screen.
- **Typed answers for INPUT.** A check's `run` can list answers. The hidden run waits until the program is at an INPUT prompt (system variable `FLAGX`, bit 5), then types the answer and ENTER. If the program never asks, the check says so rather than typing into the command line.
- **Fixtures as for assembly.** The files are `start.bas`, `reference.bas`, `alternative.bas` and `wrong-*.bas`. A wrong fixture names its expected words in its first line, `   1 REM expect: <words>`.
- **Checks still run in the worker.** The worker picks the runner by the check's language.
- **A typing line for touch, not a keypad.** The plan said on-screen keys. An INPUT often wants letters, and the lessons' keypad has only digits, so a touch screen gets a line it types into with its own keyboard instead. The line is sent through the same character-to-key map the check uses, with Enter, Delete and BREAK beside it. This is the one change from the agreed design, flagged for review.

## Found on the way

- **`tick()` runs at most four frames a call.** It paces a page's animation, and its cap was undocumented (emu198x#2448). The hidden run had used it, so every check, assembly included, ran its program for four frames whatever it asked. Checks now call `step()` once per frame, with a test that counts frames.
- **`runCode()` and `runBasic()` run frames of their own before they return:** the boot, plus about 24 frames of an assembly program. Tests that count frames compare runs of different lengths, not absolute counts.

## Tasks

1. `src/lib/spectrum-basic-variables.ts`: read a named variable (number, string or array) from a 48K's memory. Verified against the real ROM: assign values with `LET`, then read them back. This covers small integers, full floating-point values and strings.
2. `src/lib/course-check.ts` and `src/lib/course-run.ts`: `language`, `run.answers`, `variable()`, `report()`, and `runBasicStage()`. Verified by unit tests on the real ROM, including a program that never reaches INPUT and one that stops with an error report.
3. `src/lib/course-checks.test.ts`: pick the runner and the file extension by language, and accept `REM expect:` in BASIC fixtures.
4. `src/courses/sinclair-zx-spectrum/preview/hello-name/`: a BASIC preview stage. The learner makes the program greet the name it was given, with fixtures. Verified by the fixture test, and by breaking the check to watch the test fail.
5. `src/lib/course-check-worker.ts`: run BASIC checks.
6. `CourseStage.astro`: a BASIC stage uses the BASIC listing editor and an inline Spectrum, which loads the listing's tape the way `basic-machine.ts` does. Click the screen to type; on-screen keys for touch.
7. The catalogue preview gains the BASIC stage. Playwright covers the same behaviours as the assembly stage, plus typing an answer into the visible machine.

## Checks before the pull request

`npm run check`, the course-stage Playwright spec, a look at both widths with the keyboard only, and `npm run check:release` before merging.

## Added on 8 December 2026: held keys and the beeper

The [Meet BASIC course brief](https://github.com/code198x/docs/blob/proposal/meet-basic-fresh/platforms/sinclair-zx-spectrum/courses/meet-basic/brief.md) needs both, and the owner asked for them because later courses will too.

- **Held keys.** A check's `run.keys` lists keys to hold, each with the frame to press it (counted from the start of the run, after any answers) and how many frames to hold it. Keys use the same names `answers` types, plus `enter`. A key still down when the run ends is let go. This drives programs that poll with `INKEY$`, which `answers` can't.
- **The beeper.** With `run.listen`, the check's machine turns on its audio as soon as it exists, since a listing starts running before the check's own frames. `machine.sound()` hands back the notes it played: each note's start frame (negative if it began before the run), its length in frames and its pitch. Pitch is timed from the waveform's crossings within each frame, so a frame a note starts or ends partway through still gives the note's pitch; `BEEP .2,0` reads as one note of about ten frames at about 262 Hz. A check that asks for sound without listening fails with a message blaming the check, not the learner.

Both are covered in `src/lib/course-run-basic.test.ts` on the real 48K ROM.

Tape saving, the third capability the brief needs, waits for Emu198x's browser package to hand back what a `SAVE` wrote (its core already records it).
