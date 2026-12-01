// Keep bookmarks to the retired Spectrum games, the retired assembly Meet the
// Machine experiments and their published lessons useful.
const track = '/sinclair-zx-spectrum/assembly';
const destination = `/systems${track}/`;
const retiredModules = [
  ['gloaming', 20],
  ['the-long-night', 10],
  ['shadowkeep', 19],
  ['game-01-shadowkeep', 19],
  ['meet-the-machine', 16],
];

export const spectrumAssemblyRetirementRedirects = Object.fromEntries(
  retiredModules.flatMap(([slug, unitCount]) => {
    const units = Array.from({ length: unitCount }, (_, index) =>
      `/unit-${String(index + 1).padStart(2, '0')}`,
    );
    return [track, `/systems${track}`].flatMap((prefix) =>
      ['', ...units].map((unit) => [`${prefix}/${slug}${unit}`, destination]),
    );
  }),
);
