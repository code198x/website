# Use the Spectrum's instruction address for program hints

Emu198x #2441 reproduced a false warning while a program loops on its last
instruction. The raw program counter reaches the end of the byte range while
the Z80 reads the branch operands.

1. Exercise the runner with an in-range instruction address, an out-of-range
   raw program counter, and a real instruction outside the program. Confirm
   that the first case currently reports the wrong verdict.
2. Have `src/lib/spectrum-runner.ts` use the instruction address. In
   `src/lib/verdict.ts`, require an address for address-based verdicts and
   retain the disabled-interrupt HALT verdict when the CPU has no active
   instruction. Restore the hint in Meet Assembly unit 1.
3. Pin the first published Spectrum package containing Emu198x PR #2467 in
   `package.json` and `package-lock.json`. Replay the original program with
   that exact package, then run the website tests and checks before merging.
