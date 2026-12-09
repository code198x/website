/**
 * What a course adds to the stage's editor: line numbers, so a hint or an
 * error can name a line, and a band on the line the challenge is about, so
 * the learner is pointed at the work and need not hunt for it.
 *
 * The editor is a native textarea over a coloured mirror (assembly-editor.ts).
 * Both additions sit in a layer above them that takes no clicks, and follow
 * the textarea as it scrolls. The band is found by a phrase in the source,
 * usually a comment, so it stays on its line as lines are added above it and
 * goes when the phrase does.
 */
const LINE = 24; // the editor's line height, in pixels
const TOP = 16; // its padding above the first line

/** The line a phrase is on, counted from 0, or -1. */
export function markedLine(source: string, mark: string | undefined): number {
  if (!mark) return -1;
  return source.split('\n').findIndex((line) => line.includes(mark));
}

/** The line numbers for a source, one to a line. */
export function lineNumbers(source: string): string {
  return Array.from({ length: source.split('\n').length }, (_, place) => place + 1).join('\n');
}

function attach(wrapper: HTMLElement, mark: string | undefined) {
  const source = wrapper.querySelector<HTMLTextAreaElement>('textarea')!;
  const layer = document.createElement('div');
  layer.className = 'course-editor-layer';
  layer.setAttribute('aria-hidden', 'true');
  const band = document.createElement('div');
  band.className = 'course-editor-mark';
  const gutter = document.createElement('pre');
  gutter.className = 'course-editor-gutter';
  layer.append(band, gutter);
  wrapper.append(layer);
  wrapper.classList.add('course-editor');

  let line = -1;
  const follow = () => {
    gutter.style.transform = `translateY(${-source.scrollTop}px)`;
    band.hidden = line < 0;
    band.style.transform = `translateY(${TOP + line * LINE - source.scrollTop}px)`;
  };
  const refresh = () => {
    gutter.textContent = lineNumbers(source.value);
    line = markedLine(source.value, mark);
    follow();
  };
  source.addEventListener('input', refresh);
  source.addEventListener('scroll', follow);
  refresh();
  // Open on the work: the marked line a few lines down from the top.
  if (line > 6) source.scrollTop = (line - 4) * LINE;
  follow();
}

/** Decorates a stage's editor once its coloured mirror has arrived. */
export function decorateEditor(root: HTMLElement, mark: string | undefined) {
  const ready = () => {
    const wrapper = root.querySelector<HTMLElement>('.assembly-editor:not(.course-editor)');
    if (wrapper) attach(wrapper, mark);
    return !!wrapper;
  };
  if (ready()) return;
  const watch = new MutationObserver(() => {
    if (ready()) watch.disconnect();
  });
  watch.observe(root, { childList: true, subtree: true });
}
