/**
 * A running machine's canvas at a whole multiple of its own pixels.
 *
 * family-visual-identity.md §7: a screen renders at a whole multiple of its
 * true grid, never a fraction; only a cell narrower than the grid at 1x (a
 * phone) may scale it down, and then it fits the cell. The kit's Screen does
 * this for a still capture; this does it for a live canvas, whose size can
 * change when the machine reports a new frame size.
 *
 * `maxScale` caps the multiple. Records the scale in data-scale.
 */
export function fitCanvas(canvas: HTMLCanvasElement, maxScale = 2) {
  const box = canvas.parentElement;
  if (!box || !canvas.width) return;
  const cs = getComputedStyle(box);
  const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  if (avail <= 0) return;
  const k = avail >= canvas.width ? Math.min(maxScale, Math.floor(avail / canvas.width)) : avail / canvas.width;
  canvas.style.width = `${canvas.width * k}px`;
  canvas.style.height = `${canvas.height * k}px`;
  canvas.dataset.scale = String(k);
}

export function watchCanvas(canvas: HTMLCanvasElement, maxScale = 2) {
  const refit = () => fitCanvas(canvas, maxScale);
  refit();
  const size = new ResizeObserver(refit);
  if (canvas.parentElement) size.observe(canvas.parentElement);
  const pixels = new MutationObserver(refit);
  pixels.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
  return () => {
    size.disconnect();
    pixels.disconnect();
  };
}
