# Not-found page capture

`zx-variable-not-found.png` is a real capture of a ZX Spectrum 48K reporting an
error, shown on the site's 404 page. It is evidence of what the machine prints,
not decoration: never tint, recolour or redraw it.

- **Machine:** Sinclair ZX Spectrum 48K, issue 3 (`spectrum_issue3_48k`).
- **ROM:** the unmodified Sinclair 48K ROM, SHA-1
  `5ea7c2b824672e914525d1d5c419d71b84a426a2`.
- **Emulator:** Emu198x `emu198x-spectrum`, built from `emu198x` commit
  `e73144b59` (2026-12-07).
- **What was typed:** `PRINT page` and ENTER, at the prompt after power-on. No
  variable called `page` exists, so the machine reports
  `2 Variable not found, 0:1`.
- **Capture:** 352x296, the Spectrum's 256x192 screen with its border, as Emu198x
  saves it. SHA-256
  `4e1696e09035e57597132008d6f21a26de04363fdcf064d46665fb8289dca7ee`.

To make it again, from this folder:

```sh
emu198x-spectrum --headless --script zx-variable-not-found.script.json
```

The script waits 200 frames for the power-on message, presses each key for four
frames with six between, and saves the screen 30 frames after ENTER. `P` in
keyword mode enters `PRINT`, so the keys are P, P, A, G, E, ENTER.
