# Empty-search captures

When a search finds nothing, the search panel shows a machine waiting at its
prompt. Each file here is one real capture of one machine's screen; the panel
shows a window onto it and nothing is drawn, set in a font or recoloured. They
are evidence of what the machine shows: never tint, redraw or resample them, and
show them only at whole multiples of their size.

Both were made with Emu198x built from `emu198x` commit `e73144b59`
(2026-12-07), headless, from unmodified ROMs. To make one again, from this
folder:

```sh
emu198x-spectrum --headless --script zx-empty-prompt.script.json
emu198x-c64 --headless --script c64-empty-prompt.script.json
```

Each script reproduces its capture byte for byte.

## `zx-empty-prompt.png`: ZX Spectrum 48K

- **Machine:** Sinclair ZX Spectrum 48K, issue 3 (`spectrum_issue3_48k`).
- **ROM:** the Sinclair 48K ROM, SHA-1 `5ea7c2b824672e914525d1d5c419d71b84a426a2`.
  Amstrad have kindly given their permission for the redistribution of their
  copyrighted material but retain that copyright.
- **What was typed:** ENTER, once, at the copyright message. The screen clears
  and the `K` cursor waits on the bottom line.
- **Capture:** 352x296, the 256x192 screen at (48, 48) inside its border.
  Characters are 8x8, so line *r*, column *c* is at (48 + 8*c*, 48 + 8*r*).
  Paper and border are `#c2c2c2`, ink `#000000`. SHA-256
  `64be3788db39f57d0305861499fe02125e08c22c8b869d862c11d8180475c6f9`.

## `c64-empty-prompt.png`: Commodore 64

- **Machine:** Commodore 64, the emulator's default profile.
- **ROMs:** KERNAL 901227-03 (SHA-1 `1d503e56df85a62fee696e7618dc5b4e781df1bb`),
  BASIC 901226-01 (`79015323128650c742a3694c9429aa91f355905e`), character
  901225-01 (`adc7c31e18c7c7413d54802ef2f4193da14711aa`).
- **What was typed:** `PRINT CHR$(147)`, which clears the screen. The machine
  answers `READY.` and its cursor waits on the next line. The capture is taken
  40 frames later, with the cursor lit.
- **Capture:** 416x312, the 320x200 screen at (48, 51) inside its border.
  Characters are 8x8, so line *r*, column *c* is at (48 + 8*c*, 51 + 8*r*).
  Border and text `#7868c0`, screen `#40318d`. SHA-256
  `699c96f8b3ffcf06cfedd02655c56861bcfc0581aadbfe7ef88618a9ad0d1377`.

The pictures are decoration: Pagefind's own "No results" line carries the
meaning, so the images have empty alt text and the group is hidden from
assistive technology.
