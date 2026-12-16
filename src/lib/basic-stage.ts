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
import { SpectrumRunner } from './spectrum-runner';
import { keysFor } from './spectrum-typing';

/** How long each typed key is held, then released, in milliseconds. */
const KEY_MS = 80;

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
    const transcript = root.querySelector<HTMLElement>('.basic-stage-transcript pre')!;

    const soundSwitch = root.querySelector<HTMLInputElement>('.basic-stage-sound input');

    let runner: SpectrumRunner | null = null;
    let disposed = false;
    let starting = false;
    let visible = false;
    let queue: string[][] = [];
    let held: string[] | null = null;
    let nextKeyAt = 0;
    let frames = 0;
    const say = (text: string) => { status.textContent = text; };
    const sound = soundSwitch && new SoundControl(soundSwitch, {
      running: () => runner !== null,
      attach: (sink) => runner?.setAudio(sink),
      unavailable: say,
    });
    const release = () => { runner?.releaseKeys(); queue = []; held = null; };

    /** Each frame: the screen's text for the transcript, now and then, and the next typed key when its time comes. */
    function onFrame() {
      if (runner && ++frames % 10 === 0) transcript.textContent = runner.screenText().map((row) => row.trimEnd()).join('\n').trimEnd();
      typeNext();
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
        try {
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
        runner.runBasic(text);
        runner.observeFrame(onFrame);
        runner.visible = visible;
        runner.wanted = true;
        say('Running your listing. Select the screen to type into it.');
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

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!runner) { say('Run your listing first, then type into it.'); return; }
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
      button.addEventListener('click', () => { if (runner) queue.push([button.dataset.key!]); }, { signal });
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
