/**
 * The visible BBC Micro of a BASIC course stage (BbcBasicStage.astro).
 *
 * Its hidden `.sandbox-run` button, pressed by the stage's "Run and check",
 * starts the listing on a fresh Model B in a worker of its own. The check runs
 * elsewhere, on another. Neither can start until the learner has chosen their
 * ROM files, so the stage asks for those first. The machine runs only while
 * its stage is on screen.
 */
import { ROM_NAMES, addBbcRoms, bbcRoms, forgetBbcRoms, missingBbcRoms, onBbcRoms } from './bbc-firmware';
import { BbcKeyboard } from './bbc-keyboard';
import type { BbcMachineReply, BbcMachineRequest, BbcTapeView } from './bbc-machine-worker';
import BbcMachineWorker from './bbc-machine-worker.ts?worker';

/** How long a key button is held, in milliseconds: long enough for the MOS to see it, short of its repeat. */
const TAP_MS = 80;
/** Frames drawn between updates of the screen's text. */
const TEXT_EVERY = 10;

/** What the visible machine is doing with a prompt stage's lines. */
const PROMPT_STATUS = {
  typing: 'Typing your lines.',
  waiting: 'Typing your lines.',
  asking: 'It wants the recorder started. The page starts it recording, then presses RETURN.',
  saving: 'Recording. Your program is being copied from the memory to the tape.',
  rewinding: 'Saved. The page winds the tape back to the start.',
  off: 'Switched off. The memory is empty now, but the tape still has your program.',
  on: 'Switched on again, with nothing in its memory.',
  searching: 'Playing the tape, to look for your program.',
  loading: 'Found it. Your program is being copied from the tape to the memory.',
  done: 'Your lines are typed. Select the screen to type more.',
} as const;

/** What the recorder is doing, for the label under its tape. Anything else is `Stopped`. */
const RECORDER: Partial<Record<string, string>> = { asking: 'Ready to record', saving: 'Recording', rewinding: 'Winding back', searching: 'Playing', loading: 'Playing' };

type WithoutId<T> = T extends { id: number } ? Omit<T, 'id'> : never;

/** A worker's machine: each request is answered in turn. */
class BbcRunner {
  #worker = new BbcMachineWorker();
  #waiting = new Map<number, { resolve: (reply: BbcMachineReply) => void; reject: (error: Error) => void }>();
  #next = 0;

  constructor() {
    this.#worker.onmessage = ({ data }: MessageEvent<BbcMachineReply>) => {
      const entry = this.#waiting.get(data.id);
      this.#waiting.delete(data.id);
      if ('error' in data) entry?.reject(new Error(data.error));
      else entry?.resolve(data);
    };
    this.#worker.onerror = () => this.dispose('The emulator stopped unexpectedly.');
  }

  ask(request: WithoutId<BbcMachineRequest>): Promise<BbcMachineReply> {
    const id = this.#next++;
    return new Promise((resolve, reject) => {
      this.#waiting.set(id, { resolve, reject });
      this.#worker.postMessage({ id, ...request });
    });
  }

  dispose(reason = 'The BBC Micro was switched off.') {
    this.#worker.terminate();
    for (const { reject } of this.#waiting.values()) reject(new Error(reason));
    this.#waiting.clear();
  }
}

const message = (problem: unknown) => (problem instanceof Error ? problem.message : String(problem));
const cleanups = new Set<() => void>();

function initialise() {
  for (const root of document.querySelectorAll<HTMLElement>('.basic-stage[data-machine="acorn-bbc-micro"]')) {
    if (root.dataset.ready) continue;
    root.dataset.ready = 'true';
    const controller = new AbortController();
    const { signal } = controller;
    const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
    const canvas = find<HTMLCanvasElement>('.sandbox-screen');
    const run = find<HTMLButtonElement>('.sandbox-run');
    const status = find<HTMLElement>('.basic-stage-status');
    const error = find<HTMLElement>('.listing-error');
    const source = find<HTMLTextAreaElement>('.sandbox-source');
    const line = find<HTMLInputElement>('.basic-stage-line input');
    const transcript = find<HTMLElement>('.basic-stage-transcript pre');
    const firmware = find<HTMLElement>('.basic-stage-firmware');
    const choose = find<HTMLButtonElement>('.basic-stage-choose');
    const files = find<HTMLInputElement>('.basic-stage-files');
    const problem = find<HTMLElement>('.basic-stage-firmware-problem');
    const roms = find<HTMLElement>('.basic-stage-roms');
    const tape = root.querySelector<HTMLElement>('.basic-stage-recorder');
    const prompt: { program?: string; tape?: true } | undefined = root.dataset.prompt ? JSON.parse(root.dataset.prompt) : undefined;
    const context = canvas.getContext('2d')!;

    let runner: BbcRunner | null = null;
    let running = false;
    let visible = false;
    let frame = 0;
    let last = 0;
    let drawn = 0;
    /** What was said once every line was typed, which is said once: the learner may be somewhere else on the page. */
    let done: string | undefined;
    /** A run was asked for before there were ROMs to run it with. */
    let wanted = false;
    let arriving = false;
    let starting = false;
    /** Run was pressed while a start was under way: the listing may have changed since, so start again after it. */
    let pressed = false;
    const say = (text: string) => { status.textContent = text; };
    const send = (request: WithoutId<BbcMachineRequest>) => { if (running) void runner!.ask(request).catch(stop); };
    const keyboard = new BbcKeyboard((key, down) => send({ do: 'key', key, down }));

    /** Draws the memory, the tape and the recorder as they are. */
    function showTape({ doing, program, name }: BbcTapeView, finished: boolean) {
      if (!tape) return;
      const part = (selector: string) => tape.querySelector<HTMLElement>(selector)!;
      tape.dataset.doing = doing ?? 'stopped';
      const set = (selector: string, text: string) => { if (part(selector).textContent !== text) part(selector).textContent = text; };
      set('.recorder-memory-holds', doing === 'off' ? 'Switched off' : program ? 'Your program' : 'Empty');
      part('.recorder-memory').toggleAttribute('data-full', program);
      set('.recorder-label', name ?? 'Blank');
      set('.recorder-doing', RECORDER[doing ?? ''] ?? 'Stopped');
      part('.recorder-buttons').hidden = !finished;
      part('.recorder-rewind').toggleAttribute('disabled', !name || !!doing);
      part('.recorder-power').toggleAttribute('disabled', doing === 'off');
    }
    tape?.querySelector('.recorder-rewind')!.addEventListener('click', () => send({ do: 'rewind' }), { signal });
    tape?.querySelector('.recorder-power')!.addEventListener('click', () => send({ do: 'power' }), { signal });

    function stop(reason: unknown) {
      if (!runner) return;
      runner.dispose();
      runner = null;
      running = false;
      if (!signal.aborted) say(`The BBC Micro stopped: ${message(reason)} Run and check starts it again.`);
    }

    /** Asks for the next picture only when the last has come, so a slow machine falls behind rather than piling up. */
    async function tick(now: number) {
      frame = 0;
      if (!running || !visible || document.hidden) return;
      const asked = runner!;
      try {
        const reply = await asked.ask({ do: 'frame', elapsed: now - last, text: drawn % TEXT_EVERY === 0 });
        last = now;
        if (asked !== runner) return;
        if ('frame' in reply && reply.frame) {
          const { pixels, width, height, text, prompt: state, tape: shown } = reply.frame;
          if (shown) showTape(shown, state === 'done');
          // Once the page's typing is over, only the learner's own work with the tape changes the message.
          const doing = state === 'done' && shown ? shown.doing : undefined;
          const now = doing === 'asking' ? 'Press RETURN to start recording.' : doing === 'off' ? PROMPT_STATUS.off : doing ? PROMPT_STATUS[doing] : state && PROMPT_STATUS[state];
          if (now && now !== status.textContent && !(state === 'done' && done === now)) say(now);
          done = state === 'done' ? now : undefined;
          if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
          context.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer as ArrayBuffer), width, height), 0, 0);
          // A prompt stage's picture isn't one to keep until every line is typed.
          if (!state || state === 'done') delete canvas.dataset.blank;
          if (text !== undefined) transcript.textContent = text;
          drawn++;
        }
      } catch (reason) {
        if (asked === runner) stop(reason);
      }
      resume();
    }
    function resume() {
      if (!running || !visible || frame) return;
      frame = requestAnimationFrame((now) => void tick(now));
    }
    function carryOn() {
      last = performance.now();
      resume();
    }

    /** Shows the place for the ROMs, or the screen, whichever it is time for. */
    async function settle() {
      const missing = await missingBbcRoms();
      if (signal.aborted) return;
      const ready = missing.length === 0;
      // Whichever part goes may hold the keyboard's focus; hand it to the one that comes.
      const leaving = (ready ? firmware : roms).contains(document.activeElement);
      firmware.hidden = ready;
      canvas.hidden = !ready;
      if (tape) tape.hidden = !ready;
      roms.hidden = !ready;
      if (leaving) (ready ? canvas : choose).focus();
      for (const item of firmware.querySelectorAll<HTMLElement>('[data-rom]')) item.toggleAttribute('data-here', !missing.includes(item.dataset.rom as never));
      if (!ready && runner) {
        runner.dispose();
        runner = null;
        running = false;
        canvas.dataset.blank = '';
      }
      if (ready && wanted) void start();
      else if (!running) say(ready ? prompt ? 'Run and check types your lines here.' : 'Run and check starts your listing here.' : missing.length < 3 ? `Still needed: ${missing.map((id) => ROM_NAMES[id]).join(' and ')}.` : '');
    }

    async function start() {
      const own = await bbcRoms();
      if (signal.aborted) return;
      // It starts once they are chosen. A run the page made on arrival leaves the focus alone.
      wanted = !own;
      if (!own) {
        if (!arriving) choose.focus();
        return;
      }
      if (starting) {
        pressed = true;
        return;
      }
      starting = true;
      error.hidden = true;
      source.removeAttribute('aria-invalid');
      say('Starting the BBC Micro…');
      keyboard.releaseAll();
      running = false;
      try {
        runner ??= new BbcRunner();
        const reply = await runner.ask({ do: 'start', roms: own, source: source.value, prompt });
        if (signal.aborted) return;
        if ('problem' in reply) {
          error.textContent = reply.problem;
          error.hidden = false;
          source.setAttribute('aria-invalid', 'true');
          say(prompt ? "Your lines can't be typed yet. The reason is shown under them." : "The BBC Micro can't run your listing yet. The reason is shown under it.");
          return;
        }
        running = true;
        carryOn();
        done = undefined;
        say(prompt ? PROMPT_STATUS.typing : 'Running your listing. Select the screen to type into it.');
      } catch (reason) {
        stop(reason);
      } finally {
        starting = false;
        if (pressed && !signal.aborted) {
          pressed = false;
          void start();
        }
      }
    }

    // CourseStage marks the page's own run, and takes the mark off as the click reaches it.
    run.addEventListener('click', () => { arriving = 'arriving' in (root.closest<HTMLElement>('.course-stage')?.dataset ?? {}); }, { signal, capture: true });
    run.addEventListener('click', () => void start(), { signal });
    source.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        run.click();
      }
    }, { signal });

    choose.addEventListener('click', () => files.click(), { signal });
    files.addEventListener('change', async () => {
      const { problems } = await addBbcRoms([...files.files ?? []], find<HTMLInputElement>('.basic-stage-remember').checked);
      files.value = '';
      problem.textContent = problems.join(' ');
    }, { signal });
    find('.basic-stage-forget').addEventListener('click', () => void forgetBbcRoms(), { signal });
    onBbcRoms(() => void settle(), signal);
    void settle();

    canvas.addEventListener('keydown', (event) => {
      if (running && event.code !== 'Tab' && keyboard.press(event)) event.preventDefault();
    }, { signal });
    canvas.addEventListener('keyup', (event) => { if (keyboard.release(event)) event.preventDefault(); }, { signal });
    canvas.addEventListener('blur', () => keyboard.releaseAll(), { signal });
    window.addEventListener('blur', () => keyboard.releaseAll(), { signal });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) carryOn(); }, { signal });

    find('.basic-stage-line').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!running) { say(prompt ? 'Press Run and check first, then type into it.' : 'Run your listing first, then type into it.'); return; }
      const reply = await runner!.ask({ do: 'type', line: line.value }).catch(() => null);
      if (reply && 'typed' in reply && reply.typed !== true) say(`"${reply.typed.untypable}" isn't on a BBC Micro's keys.`);
      else line.value = '';
    }, { signal });
    for (const button of root.querySelectorAll<HTMLButtonElement>('.basic-stage-keys [data-key]')) {
      button.addEventListener('click', () => {
        const key = button.dataset.key!;
        send({ do: 'key', key, down: true });
        setTimeout(() => send({ do: 'key', key, down: false }), TAP_MS);
      }, { signal });
    }

    // CourseStage dissolves this box into its grid (display: contents), and a
    // box-less element never intersects, so watch the stage instead.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) carryOn();
      else keyboard.releaseAll();
    });
    observer.observe(root.closest('.course-stage') ?? root);

    cleanups.add(() => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      runner?.dispose();
      runner = null;
      running = false;
    });
  }
}

initialise();
document.addEventListener('astro:page-load', initialise);
function dispose() { for (const cleanup of cleanups) cleanup(); cleanups.clear(); }
document.addEventListener('astro:before-swap', dispose);
addEventListener('pagehide', dispose);
