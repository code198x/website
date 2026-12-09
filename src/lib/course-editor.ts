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

/**
 * Puts the program and the files it includes behind one row of tabs, so a
 * file is one press away and reads like the program does. Without this the
 * files stay in the list under the editor, which still works.
 */
function tabs(root: HTMLElement, main: HTMLElement) {
  const files = [...root.querySelectorAll<HTMLTextAreaElement>('textarea.sandbox-companion')];
  const content = main.parentElement;
  if (!files.length || !content) return;
  const list = document.createElement('div');
  list.className = 'course-tabs';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Files in this program');
  const pairs: { tab: HTMLButtonElement; panel: HTMLElement; name: string }[] = [];
  const add = (name: string, panel: HTMLElement) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'course-tab';
    tab.setAttribute('role', 'tab');
    tab.id = `${root.dataset.stage}-tab-${pairs.length}`;
    tab.textContent = name;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    list.append(tab);
    pairs.push({ tab, panel, name });
  };
  const choose = (chosen: number, focus = false) => {
    pairs.forEach(({ tab, panel }, place) => {
      tab.setAttribute('aria-selected', String(place === chosen));
      tab.tabIndex = place === chosen ? 0 : -1;
      panel.hidden = place !== chosen;
    });
    if (focus) pairs[chosen].tab.focus();
    // A panel that was hidden could not follow its own scrolling.
    pairs[chosen].panel.querySelector('textarea')?.dispatchEvent(new Event('scroll'));
  };

  add('Your program', main);
  for (const file of files) {
    const panel = document.createElement('div');
    panel.className = 'course-tab-panel';
    content.append(panel);
    panel.append(file);
    file.setAttribute('aria-label', file.dataset.filename!);
    file.removeAttribute('rows');
    add(file.dataset.filename!, panel);
    // Colours are an enhancement, as they are for the program.
    void import('./assembly-editor')
      .then(({ highlightAssemblyEditor }) => highlightAssemblyEditor(file))
      .then(() => {
        const wrapper = file.closest<HTMLElement>('.assembly-editor');
        if (wrapper) attach(wrapper, undefined);
      })
      .catch(() => {});
  }
  content.querySelector<HTMLElement>('.sandbox-label')?.replaceWith(list);
  main.querySelector('textarea')?.setAttribute('aria-label', 'Your program');
  root.dataset.tabs = '';

  pairs.forEach(({ tab }, place) => tab.addEventListener('click', () => choose(place)));
  list.addEventListener('keydown', (event) => {
    const at = pairs.findIndex(({ tab }) => tab === document.activeElement);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: pairs.length - 1 }[event.key];
    if (at < 0 || to === undefined) return;
    event.preventDefault();
    choose((to + pairs.length) % pairs.length, true);
  });
  // "Edit helpers.inc, line 3" under an assembler error must open that file's
  // tab before the sandbox tries to put the caret in it.
  root.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest?.('.sandbox-diagnostic-links button');
    if (!button) return;
    const named = pairs.findIndex(({ name }) => button.textContent?.startsWith(`Edit ${name},`));
    choose(named < 0 ? 0 : named);
  }, { capture: true });
  choose(0);
}

/** Decorates a stage's editor once its coloured mirror has arrived. */
export function decorateEditor(root: HTMLElement, mark: string | undefined) {
  const ready = () => {
    const wrapper = root.querySelector<HTMLElement>('.assembly-editor:not(.course-editor)');
    if (wrapper) {
      attach(wrapper, mark);
      tabs(root, wrapper);
    }
    return !!wrapper;
  };
  if (ready()) return;
  const watch = new MutationObserver(() => {
    if (ready()) watch.disconnect();
  });
  watch.observe(root, { childList: true, subtree: true });
}
