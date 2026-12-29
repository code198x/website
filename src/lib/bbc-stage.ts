/**
 * The visible BBC Micro of a BASIC course stage (BbcBasicStage.astro).
 *
 * Its hidden `.sandbox-run` button starts a fresh Model B in a worker of its
 * own, with the listing in memory and running. From then on the listing and
 * the BBC hold one program, and either can be changed; the stage's "Run" types
 * RUN. The check runs elsewhere, on another machine. Neither can start until
 * the learner has chosen their ROM files, so the stage asks for those first.
 * The machine runs only while its stage is on screen.
 */
import { ROM_NAMES, addBbcRoms, bbcRoms, forgetBbcRoms, missingBbcRoms, onBbcRoms } from './bbc-firmware';
import type { BbcSessionView, RecorderPress } from './bbc-session';
import { BbcKeyboard } from './bbc-keyboard';
import { SoundControl, type AudioSink } from './lesson-audio';
import { bbcSnapshots } from './bbc-live';
import type { BbcMachineReply, BbcMachineRequest } from './bbc-machine-worker';
import BbcMachineWorker from './bbc-machine-worker.ts?worker';

/** How long a key button is held, in milliseconds: long enough for the MOS to see it, short of its repeat. */
const TAP_MS = 80;
/** How long the listing is left alone before a change to it goes into the machine: a pause in typing, not a gap between letters. */
const SETTLE_MS = 700;
/** Frames a program goes on for before the page says it is running. */
const BUSY_FRAMES = 50;
/** The sound chip's notes are much quieter than the Spectrum's beeper, so they are turned up to match. */
const SOUND_LEVEL = 0.7;
/** Frames drawn between updates of the screen's text. */
const TEXT_EVERY = 10;

const RUNNING = 'Running. Select the screen to give it keys, or press Escape there to stop it.';

/** What to say about the machine: what it is doing, or what it wants next. */
function describe({ off, busy, doing, key, rewinding, program, name, wound, last }: BbcSessionView): string {
  if (off) return name ? 'Switched off. The memory is empty now, but the tape still has your program.' : 'Switched off. The memory is empty now.';
  if (doing === 'asking') return key === 'record' ? 'The recorder is recording. Press RETURN on the BBC.' : 'The BBC wants the recorder started. Press Record, then RETURN on the BBC.';
  if (doing === 'saving') return key === 'record' ? 'Recording. Your program is being copied from the memory to the tape.' : "The BBC is sending your program, but the recorder isn't recording.";
  if (doing === 'loading') return 'Found it. Your program is being copied from the tape to the memory.';
  if (doing === 'searching') {
    if (!name) return 'There is nothing on the tape to find. Press Escape to stop looking.';
    if (!wound) return 'The tape has gone past your program. Wind it back, then press Play.';
    return key === 'play' ? 'Playing the tape, to look for your program.' : "The BBC is listening for your program, but the tape isn't playing. Press Play.";
  }
  if (rewinding) return 'Winding the tape back to the start.';
  if (last?.missed) return "Nothing went on the tape, because the recorder wasn't recording. Save it again.";
  if (last?.off) return program ? 'Select the screen and type.' : 'Switched on again, with nothing in its memory.';
  if (last?.saved) return 'Saved. Your program is on the tape, and still in the memory too.';
  return busy ? RUNNING : 'Select the screen and type.';
}

/** What the recorder is doing, for the label under its tape. */
function recorderIs({ doing, key, rewinding, wound, name }: BbcSessionView): string {
  if (rewinding) return 'Winding back';
  if (key === 'record') return doing === 'saving' ? 'Recording' : 'Ready to record';
  if (key === 'play') return doing === 'loading' || (doing === 'searching' && name && wound) ? 'Playing' : 'Ready to play';
  return 'Stopped';
}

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
    // A prompt stage has no listing, so neither of these.
    const error = root.querySelector<HTMLElement>('.listing-error');
    const source = root.querySelector<HTMLTextAreaElement>('.sandbox-source');
    const line = find<HTMLInputElement>('.basic-stage-line input');
    const transcript = find<HTMLElement>('.basic-stage-transcript pre');
    const firmware = find<HTMLElement>('.basic-stage-firmware');
    const choose = find<HTMLButtonElement>('.basic-stage-choose');
    const files = find<HTMLInputElement>('.basic-stage-files');
    const problem = find<HTMLElement>('.basic-stage-firmware-problem');
    const roms = find<HTMLElement>('.basic-stage-roms');
    const tape = root.querySelector<HTMLElement>('.basic-stage-recorder');
    const prompt: { program?: string } | undefined = root.dataset.prompt ? JSON.parse(root.dataset.prompt) : undefined;
    /** The stage's own Run button, where there is a listing to run. */
    const go = root.closest('.course-stage')?.querySelector<HTMLButtonElement>('.course-stage-run');
    const context = canvas.getContext('2d')!;

    let runner: BbcRunner | null = null;
    let running = false;
    let visible = false;
    let frame = 0;
    let sink: AudioSink | null = null;
    const sound = new SoundControl(root.querySelector<HTMLInputElement>('.basic-stage-sound input')!, {
      running: () => running,
      attach: (to) => { sink = to; },
      unavailable: (text) => say(text),
    }, SOUND_LEVEL);
    /** A browser keeps sound off until the learner has used the page, so this waits for them to press something. */
    const openSound = () => { sink ??= sound.prepare(); };
    const stage = root.closest<HTMLElement>('.course-stage') ?? root;
    for (const used of ['pointerdown', 'keydown'] as const) stage.addEventListener(used, openSound, { signal });
    let last = 0;
    let drawn = 0;
    let busyFor = 0;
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
    function showTape(view: BbcSessionView) {
      if (!tape) return;
      const part = (selector: string) => tape.querySelector<HTMLElement>(selector)!;
      const set = (selector: string, text: string) => { if (part(selector).textContent !== text) part(selector).textContent = text; };
      const recorder = recorderIs(view);
      // The way the program is going, for the arrow; and whether the reels turn.
      tape.dataset.copying = view.doing === 'saving' && view.key === 'record' ? 'out' : view.doing === 'loading' ? 'in' : '';
      tape.dataset.reels = view.rewinding ? 'back' : recorder === 'Recording' || recorder === 'Playing' ? 'on' : '';
      set('.recorder-memory-holds', view.off ? 'Switched off' : view.program ? 'Your program' : 'Empty');
      part('.recorder-memory').toggleAttribute('data-full', view.program);
      set('.recorder-label', view.name ?? 'Blank');
      set('.recorder-doing', recorder);
      set('.recorder-power', view.off ? 'Switch on' : 'Switch off');
      part('.recorder-power').dataset.button = view.off ? 'on' : 'off';
      for (const key of ['record', 'play']) part(`[data-button="${key}"]`).setAttribute('aria-pressed', String(view.key === key));
    }
    for (const button of tape?.querySelectorAll<HTMLElement>('[data-button]') ?? []) {
      button.addEventListener('click', (event) => {
        send({ do: 'press', button: button.dataset.button as RecorderPress });
        // The next thing is nearly always typed. The keyboard's own focus stays where it was put.
        if (event.detail) canvas.focus({ preventScroll: true });
      }, { signal });
    }

    /** The listing has a change the machine hasn't had: it can't be stored yet, or the machine is busy. */
    let ahead = false;
    let waiting = false;
    let settling: ReturnType<typeof setTimeout> | undefined;
    /** The listing is being changed to match the machine. */
    let following = false;

    /** Puts the listing into the machine's memory. */
    async function put(how: 'program' | 'run' = 'program') {
      if (!source || !running) return;
      const asked = runner!;
      const text = source.value;
      const reply = await asked.ask({ do: how, source: text }).catch(() => null);
      if (!reply || asked !== runner || text !== source.value) return;
      const refused = 'problem' in reply ? reply.problem : '';
      waiting = 'placed' in reply && !reply.placed;
      ahead = waiting || !!refused;
      error!.hidden = !refused;
      error!.textContent = refused && `This isn't in the BBC yet. ${refused}`;
      if (refused) source.setAttribute('aria-invalid', 'true');
      else source.removeAttribute('aria-invalid');
    }
    source?.addEventListener('input', () => {
      if (following) return;
      ahead = true;
      clearTimeout(settling);
      settling = setTimeout(() => void put(), SETTLE_MS);
    }, { signal });
    go?.addEventListener('click', (event) => {
      clearTimeout(settling);
      // With no machine yet, a new one runs it as it starts.
      if (running) void put('run');
      else run.click();
      // Under a long listing the button is a long way from the screen, and the machine runs only in view.
      if (!canvas.hidden) canvas.scrollIntoView({ block: 'nearest' });
      // A program that is running wants keys. The keyboard's own focus stays where it was put.
      if (event.detail && !canvas.hidden) canvas.focus({ preventScroll: true });
    }, { signal });
    /** Shows a program changed on the machine, unless the learner is part of the way through changing it here. */
    function follow(listing: string) {
      if (ahead) return;
      following = true;
      source!.value = listing.trimEnd();
      source!.dispatchEvent(new Event('input', { bubbles: true }));
      following = false;
    }

    function stop(reason: unknown) {
      if (!runner) return;
      runner.dispose();
      runner = null;
      running = false;
      if (!signal.aborted) say(`The BBC Micro stopped: ${message(reason)} Start again gives you another.`);
    }

    /** Asks for the next picture only when the last has come, so a slow machine falls behind rather than piling up. */
    async function tick(now: number) {
      frame = 0;
      if (!running || !visible || document.hidden) {
        if (sink) sink.active = false;
        return;
      }
      if (sink) sink.active = true;
      const asked = runner!;
      try {
        const reply = await asked.ask({ do: 'frame', elapsed: now - last, text: drawn % TEXT_EVERY === 0, rate: sink?.sampleRate ?? null });
        last = now;
        if (asked !== runner) return;
        if ('frame' in reply && reply.frame) {
          const { audio, pixels, width, height, text, session, listing } = reply.frame;
          if (audio) sink?.push(audio);
          if (listing !== undefined) follow(listing);
          if (waiting && text !== undefined) void put();
          if (session) {
            showTape(session);
            const now = waiting ? "The BBC is busy, so your change isn't in it yet. Press Escape on its screen." : describe(session);
            // A quick command is over before this is worth saying.
            if (now === RUNNING) busyFor++;
            else busyFor = 0;
            if (now !== status.textContent && drawn % TEXT_EVERY === 0 && (now !== RUNNING || busyFor > BUSY_FRAMES)) say(now);
          }
          if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
          context.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer as ArrayBuffer), width, height), 0, 0);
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
      }
      if (ready && wanted) void start();
      else if (!running) say(ready ? 'Start again switches the BBC Micro on.' : missing.length < 3 ? `Still needed: ${missing.map((id) => ROM_NAMES[id]).join(' and ')}.` : '');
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
      if (error) error.hidden = true;
      source?.removeAttribute('aria-invalid');
      say('Starting the BBC Micro…');
      keyboard.releaseAll();
      running = false;
      try {
        runner ??= new BbcRunner();
        const reply = await runner.ask({ do: 'start', roms: own, source: source?.value ?? '', prompt });
        if (signal.aborted) return;
        running = true;
        carryOn();
        drawn = 0;
        void put();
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
    source?.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        (go ?? run).click();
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
      if (!running) { say("The BBC Micro isn't on yet."); return; }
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

    if (prompt) {
      // On a touch screen the line box is the way to type, not an extra.
      if (matchMedia('(pointer: coarse)').matches) find<HTMLDetailsElement>('.basic-stage-input').open = true;
      bbcSnapshots.set(root, async () => {
        const reply = running ? await runner!.ask({ do: 'snapshot' }) : null;
        return reply && 'snapshot' in reply ? reply.snapshot : null;
      });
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
      sound.dispose();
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
