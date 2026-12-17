/**
 * The visible Spectrum of a BASIC course stage (BasicStage.astro).
 *
 * Its hidden `.sandbox-run` button, pressed by the stage's "Run and check",
 * runs the listing on a fresh 48K. It goes straight into memory, as it does on
 * the check's own Spectrum, so both show the same screen: a tape's "Program:"
 * line would sit on the top row, over a learner's own title. The check itself
 * runs elsewhere, in the stage's worker. The
 * machine runs only while its stage is on screen, and typed lines are sent a
 * key at a time, slowly enough for the ROM to see each one.
 */
import { basicTapeInWorker } from './basic-tape-client';
import { SoundControl } from './lesson-audio';
import type { Typed } from './course-check';
import { promptLines, READ_FRAMES, typeAtPrompt, type PromptState } from './spectrum-prompt';
import { SpectrumRunner } from './spectrum-runner';
import { keysFor } from './spectrum-typing';

/** How long each typed key is held, then released, in milliseconds. */
const KEY_MS = 80;

/** The shortest time between a prompt stage's steps, in milliseconds: one frame of the Spectrum. */
const FRAME_MS = 20;
/** The longest a prompt stage's Spectrum waits for a line, in steps. A check waits less, and says why. */
const PATIENCE = 3000;
/** How long the Spectrum stays off, long enough to see. */
const OFF_MS = 1200;

/** What the Spectrum is doing with a prompt stage's lines, where there is something to say. */
const PROMPT_STATUS: Partial<Record<PromptState['doing'], string>> = {
  typing: 'Typing your lines.',
  saving: 'Saving to the tape, at the speed a real one takes.',
  loading: 'Loading from the tape. The page runs this part faster.',
  switching: 'Switched off. It comes back on with the same tape in the recorder.',
};

const message = (problem: unknown) => (problem instanceof Error ? problem.message : String(problem)).replace(/^Error:\s*/, '');

const cleanups = new Set<() => void>();
function initialise() {
  for (const root of document.querySelectorAll<HTMLElement>('.basic-stage[data-machine="sinclair-zx-spectrum"]')) {
    if (root.dataset.ready) continue;
    root.dataset.ready = 'true';
    const controller = new AbortController();
    const { signal } = controller;
    const name = root.dataset.name!;
    const canvas = root.querySelector<HTMLCanvasElement>('.sandbox-screen')!;
    const run = root.querySelector<HTMLButtonElement>('.sandbox-run')!;
    const status = root.querySelector<HTMLElement>('.basic-stage-status')!;
    const listing = root.querySelector<HTMLElement>('[data-basic-listing]')!;
    const error = listing.querySelector<HTMLElement>('.listing-error')!;
    const source = listing.querySelector<HTMLTextAreaElement>('textarea')!;
    const form = root.querySelector<HTMLFormElement>('.basic-stage-line')!;
    const line = form.querySelector<HTMLInputElement>('input')!;
    const program = root.dataset.prompt;
    const keep = root.querySelector<HTMLButtonElement>('.basic-stage-tape');
    const transcript = root.querySelector<HTMLElement>('.basic-stage-transcript pre')!;

    const soundSwitch = root.querySelector<HTMLInputElement>('.basic-stage-sound input');

    let runner: SpectrumRunner | null = null;
    let disposed = false;
    let starting = false;
    let visible = false;
    let queue: string[][] = [];
    let held: string[] | null = null;
    let nextKeyAt = 0;
    /** A prompt stage's lines being typed, and the tape they saved. */
    let typing: Generator<PromptState, Typed[]> | null = null;
    let nextStepAt = 0;
    let tape: Uint8Array | null = null;
    /** Counts the runs, so that one still switching on knows it has been replaced. */
    let runs = 0;
    let frames = 0;
    const say = (text: string) => { status.textContent = text; };
    const sound = soundSwitch && new SoundControl(soundSwitch, {
      running: () => runner !== null,
      attach: (sink) => runner?.setAudio(sink),
      unavailable: say,
    });
    const release = () => { runner?.releaseKeys(); queue = []; held = null; };

    function download(bytes: Uint8Array) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' }));
      link.download = `${name}.tap`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    /** Each frame: the screen's text for the transcript, now and then, and the next typed key when its time comes. */
    function onFrame() {
      if (runner && ++frames % 10 === 0) transcript.textContent = runner.screenText().map((row) => row.trimEnd()).join('\n').trimEnd();
      if (typing) typeLines();
      else typeNext();
    }

    /** The next step of typing a prompt stage's lines. */
    function typeLines() {
      const now = performance.now();
      if (now < nextStepAt) return;
      nextStepAt = now + FRAME_MS;
      const step = typing!.next();
      if (step.done) {
        typing = null;
        const last = step.value.at(-1);
        say(last?.refused ? "The Spectrum wouldn't take that line, so it put a flashing ? in it." : last?.busy ? 'The Spectrum is still waiting. Press BREAK to stop it.' : 'Your lines are typed. Select the screen to type more.');
        return;
      }
      const doing = PROMPT_STATUS[step.value.doing];
      if (doing && status.textContent !== doing) say(doing);
      if (step.value.doing === 'switching') void switchOffAndOn(step.value.tape);
    }

    /** Replaces the Spectrum with one just switched on, with the tape in it. */
    async function switchOffAndOn(saved: Uint8Array) {
      const run = runs;
      tape = saved;
      if (keep) keep.hidden = false;
      canvas.dataset.off = '';
      runner?.dispose();
      runner = null;
      await new Promise((resolve) => setTimeout(resolve, OFF_MS));
      if (disposed || run !== runs) return;
      const created = await SpectrumRunner.create(canvas, say);
      if (disposed || run !== runs) { created.dispose(); return; }
      created.insertTape(saved);
      delete canvas.dataset.off;
      runner = created;
      runner.observeFrame(onFrame);
      runner.visible = visible;
      runner.wanted = true;
    }

    function typeNext() {
      const now = performance.now();
      if (!runner || now < nextKeyAt) return;
      if (held) {
        for (const key of [...held].reverse()) runner.setKey(key, false);
        held = null;
      } else if (queue.length) {
        held = queue.shift()!;
        for (const key of held) runner.setKey(key, true);
      } else return;
      nextKeyAt = now + KEY_MS;
    }

    async function start() {
      if (starting) return;
      starting = true;
      // A browser keeps sound off until the learner has used the page, so the run made on arrival doesn't ask for it.
      if (navigator.userActivation?.hasBeenActive ?? true) sound?.prepare();
      run.disabled = true;
      error.hidden = true;
      source.removeAttribute('aria-invalid');
      say('Starting the Spectrum…');
      try {
        const text = source.value;
        runs++;
        typing = null;
        delete canvas.dataset.off;
        const lines = program === undefined ? null : promptLines(text);
        if (lines && 'problem' in lines) {
          error.textContent = lines.problem;
          error.hidden = false;
          source.setAttribute('aria-invalid', 'true');
          say("Your lines can't be typed yet. The problem is shown under them.");
          return;
        }
        if (!lines) try {
          // The tape isn't used. Converting the listing in a worker first means
          // one that can't be converted never reaches the visible machine.
          await basicTapeInWorker(text, name.slice(0, 10));
          if (disposed) return;
        } catch (problem) {
          error.textContent = message(problem);
          error.hidden = false;
          source.setAttribute('aria-invalid', 'true');
          say("The Spectrum couldn't take your listing. The problem is shown under it.");
          return;
        }
        // Free the old machine before making the next one (see emu198x#2445).
        release();
        runner?.dispose();
        runner = null;
        const created = await SpectrumRunner.create(canvas, say);
        if (disposed) { created.dispose(); return; }
        runner = created;
        runner.setAudio(sound?.sink ?? null);
        runner.runBasic(program ?? text);
        if (lines) typing = typeAtPrompt(() => runner!.prompt, lines, PATIENCE, READ_FRAMES);
        runner.observeFrame(onFrame);
        runner.visible = visible;
        runner.wanted = true;
        say(lines ? PROMPT_STATUS.typing! : 'Running your listing. Select the screen to type into it.');
      } catch (problem) {
        say(`The Spectrum couldn't start: ${message(problem)}`);
      } finally {
        starting = false;
        run.disabled = false;
      }
    }

    run.addEventListener('click', () => void start(), { signal });
    source.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        run.click();
      }
    }, { signal });

    // While the page types, the learner's keys would land in the middle of its lines.
    canvas.addEventListener('keydown', (event) => {
      if (!typing || event.code === 'Tab') return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { signal });
    keep?.addEventListener('click', () => { if (tape) download(tape); }, { signal });
    listing.querySelector('.listing-download')?.addEventListener('click', async () => {
      try {
        download(await basicTapeInWorker(source.value, name.slice(0, 10)));
      } catch (problem) {
        error.textContent = message(problem);
        error.hidden = false;
      }
    }, { signal });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (typing) { say('Wait until your lines have been typed.'); return; }
      if (!runner) { say(program === undefined ? 'Run your listing first, then type into it.' : 'Press Run and check first, then type into it.'); return; }
      const keys: string[][] = [];
      for (const character of line.value) {
        const chord = keysFor(character);
        if (!chord) { say(`"${character}" isn't on a Spectrum's keys.`); return; }
        keys.push(chord);
      }
      queue.push(...keys, ['Enter']);
      line.value = '';
    }, { signal });
    for (const button of root.querySelectorAll<HTMLButtonElement>('.basic-stage-keys [data-key]')) {
      button.addEventListener('click', () => { if (runner && !typing) queue.push([button.dataset.key!]); }, { signal });
    }

    for (const button of root.querySelectorAll<HTMLButtonElement>('.basic-stage-hold [data-hold]')) {
      const codes = keysFor(button.dataset.hold!) ?? [];
      const hold = (down: boolean) => {
        if (button.hasAttribute('data-down') === down) return;
        button.toggleAttribute('data-down', down);
        for (const code of codes) runner?.setKey(code, down);
      };
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        button.setPointerCapture(event.pointerId);
        hold(true);
      }, { signal });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) button.addEventListener(end, () => hold(false), { signal });
      button.addEventListener('keydown', (event) => { if (event.key === ' ' || event.key === 'Enter') hold(true); }, { signal });
      // A long press would open a phone's menu over the Spectrum.
      button.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    }

    // CourseStage dissolves this box into its grid (display: contents), and a
    // box-less element never intersects, so watch the stage instead.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) release();
      if (runner) runner.visible = visible;
    });
    observer.observe(root.closest('.course-stage') ?? root);

    cleanups.add(() => {
      disposed = true;
      controller.abort();
      observer.disconnect();
      sound?.dispose();
      runner?.dispose();
      runner = null;
    });
  }
}

initialise();
document.addEventListener('astro:page-load', initialise);
function dispose() { for (const cleanup of cleanups) cleanup(); cleanups.clear(); }
document.addEventListener('astro:before-swap', dispose);
addEventListener('pagehide', dispose);
