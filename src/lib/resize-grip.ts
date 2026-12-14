/**
 * The concept's resize handle for a program editor: the panel's whole bottom
 * edge, the same in every browser, and keyboard-operable. Drag it, or focus
 * it and press Up or Down to move one line at a time (Home and End go to the
 * smallest and a generous largest size).
 *
 * It replaces the textarea's own corner handle, which is a few pixels wide,
 * missing on touch, and styled differently in each engine.
 *
 * `target` is the element whose height changes (the editor, or the wrapper
 * the syntax mirror puts round it); `panel` is where the grip goes, as its
 * last child. The panel gets `is-sized` once the reader has chosen a height,
 * so a layout that otherwise sizes the editor to its neighbour can let go.
 */
export function attachResizeGrip(target: HTMLElement, panel: HTMLElement, label = 'Resize the program editor') {
  if (panel.querySelector(':scope > .tr-grip')) return;
  const grip = document.createElement('div');
  grip.className = 'tr-grip';
  grip.tabIndex = 0;
  grip.setAttribute('role', 'separator');
  grip.setAttribute('aria-orientation', 'horizontal');
  grip.setAttribute('aria-label', label);
  const textarea = target.matches('textarea') ? target as HTMLTextAreaElement : target.querySelector('textarea');
  if (textarea?.id) grip.setAttribute('aria-controls', textarea.id);
  const min = () => Math.max(96, parseFloat(getComputedStyle(textarea ?? target).minHeight) || 0);
  const max = () => Math.max(min(), Math.round(innerHeight * 1.5));
  const line = () => parseFloat(getComputedStyle(textarea ?? target).lineHeight) || 24;
  const report = (height: number) => {
    const v = Math.round(Math.min(max(), Math.max(min(), height)));
    grip.setAttribute('aria-valuemin', String(Math.round(min())));
    grip.setAttribute('aria-valuemax', String(max()));
    grip.setAttribute('aria-valuenow', String(v));
    grip.setAttribute('aria-valuetext', `${Math.round(v / line())} lines`);
  };
  const set = (h: number) => {
    const v = Math.round(Math.min(max(), Math.max(min(), h)));
    target.style.height = `${v}px`;
    if (textarea && textarea !== target) textarea.style.height = '100%';
    panel.classList.add('is-sized');
    report(v);
  };
  grip.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    const y0 = e.clientY;
    const h0 = target.offsetHeight;
    grip.setPointerCapture(e.pointerId);
    grip.classList.add('dragging');
    const move = (m: PointerEvent) => set(h0 + m.clientY - y0);
    const up = () => {
      grip.classList.remove('dragging');
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      grip.removeEventListener('lostpointercapture', up);
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
    grip.addEventListener('lostpointercapture', up);
  });
  grip.addEventListener('keydown', (e) => {
    const h = target.offsetHeight;
    const to = ({ ArrowDown: h + line(), ArrowUp: h - line(), Home: min(), End: max() } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    set(to);
  });
  panel.append(grip);
  grip.addEventListener('focus', () => report(target.offsetHeight));
  report(target.offsetHeight);
}
