# Not-found page captures

The 404 page shows a machine saying the page's own words. Each file here is one
real capture of one machine's screen; the page shows windows onto it (the
heading, each link, the error report) and nothing is drawn, set in a font or
recoloured. They are evidence of what the machine prints: never tint, redraw or
resample them, and show them only at whole multiples of their size.

Both were made with Emu198x built from `emu198x` commit `e73144b59`
(2026-12-07), headless, from unmodified ROMs. To make one again, from this
folder:

```sh
emu198x-spectrum --headless --script zx-not-found.script.json
emu198x-c64 --headless --script c64-not-found.script.json
```

Each script reproduces its capture byte for byte.

## `zx-not-found.png`: ZX Spectrum 48K

- **Machine:** Sinclair ZX Spectrum 48K, issue 3 (`spectrum_issue3_48k`).
- **ROM:** the Sinclair 48K ROM, SHA-1 `5ea7c2b824672e914525d1d5c419d71b84a426a2`.
  Amstrad have kindly given their permission for the redistribution of their
  copyrighted material but retain that copyright.
- **What was typed:** a nine-line BASIC program that prints the heading and the
  four links, the links with the INV VIDEO key (CAPS SHIFT and 4) inside each
  string; then `RUN`; then `PRINT page`. No variable called `page` exists, so
  the machine reports `2 Variable not found, 0:1`.
- **Capture:** 352x296, the 256x192 screen at (48, 48) inside its border.
  Characters are 8x8, so line *r*, column *c* is at (48 + 8*c*, 48 + 8*r*).
  Paper and border are `#c2c2c2`, ink `#000000`. SHA-256
  `72729256b904cf2c2832c3e49e6f562aef3bf3630682ad07df3ef27289bb3c04`.

## `c64-not-found.png`: Commodore 64

- **Machine:** Commodore 64, the emulator's default profile.
- **ROMs:** KERNAL 901227-03 (SHA-1 `1d503e56df85a62fee696e7618dc5b4e781df1bb`),
  BASIC 901226-01 (`79015323128650c742a3694c9429aa91f355905e`), character
  901225-01 (`adc7c31e18c7c7413d54802ef2f4193da14711aa`).
- **What was typed:** a six-line BASIC program. `POKE 646,1` sets the text
  colour to white, `CHR$(147)` clears the screen, and `CHR$(18)` switches
  reverse video on for each link. The last line puts the text colour back to
  light blue. Then `RUN`, then `GOTO 404`. There is no line 404, so the machine
  reports `?UNDEF'D STATEMENT  ERROR`.
- **Capture:** 416x312, the 320x200 screen at (48, 51) inside its border.
  Characters are 8x8, so line *r*, column *c* is at (48 + 8*c*, 51 + 8*r*).
  Border `#7868c0`, screen `#40318d`, the white `#ffffff`. SHA-256
  `0259d4f7a5cade0076cca1d024b802e8cd9a48977249ef264713011daa4a69e9`.

The heading and links are white on the C64 because its stock light blue on blue
measures about 2.6:1, under the 4.5:1 the site holds text to. White is the
machine's own colour 1.
