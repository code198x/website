// Keep links to the retired Spectrum planned-game slots useful. The slots never
// had lessons, so their URLs already went to the track page; once the slots left
// the module catalogues, legacy-system-redirects.mjs no longer lists them, and
// this does. The Spectrum curriculum is now a skill tree in code198x/docs:
// platforms/sinclair-zx-spectrum/curriculum.md.
export const retiredSpectrumSlots = {
  basic: [
    'the-hungry-maze',
    'blockstorm',
    'rooftops-pt1',
    'rooftops-pt2',
    'stonefall-pt1',
    'stonefall-pt2',
    'dorin-pt1',
    'dorin-pt2',
    'thornwood-pt1',
    'thornwood-pt2',
  ],
  assembly: [
    'lamplight',
    'ricochet',
    'deepdelve',
    'nibble-run',
    'skyhawk',
    'greypeak',
    'starfall',
    'hard-rain',
    'wyrmhold',
    'spectral-legacy',
  ],
};

export const spectrumSlotRetirementRedirects = Object.fromEntries(
  Object.entries(retiredSpectrumSlots).flatMap(([track, slugs]) => {
    const path = `/sinclair-zx-spectrum/${track}`;
    const destination = `/systems${path}`;
    return slugs.flatMap((slug) => [
      [`${path}/${slug}`, destination],
      [`/systems${path}/${slug}`, destination],
    ]);
  }),
);
