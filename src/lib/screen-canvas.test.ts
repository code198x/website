import { afterEach, expect, it, vi } from 'vitest';
import { fitCanvas } from './screen-canvas';

afterEach(() => vi.unstubAllGlobals());

it.each([[176, 0.5], [600, 1], [704, 2], [1200, 2]])(
  'fits a 352-pixel screen into %i usable pixels',
  (available, scale) => {
    vi.stubGlobal('getComputedStyle', () => ({ paddingLeft: '12px', paddingRight: '8px' }));
    const canvas = {
      parentElement: { clientWidth: available + 20 },
      width: 352, height: 296, style: {}, dataset: {},
    } as unknown as HTMLCanvasElement;
    fitCanvas(canvas);
    expect(canvas.style.width).toBe(`${352 * scale}px`);
    expect(canvas.style.height).toBe(`${296 * scale}px`);
    expect(canvas.dataset.scale).toBe(String(scale));
  },
);
