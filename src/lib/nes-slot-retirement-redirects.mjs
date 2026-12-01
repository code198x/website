// Keep links to the retired NES planned-game slots useful. The slots never had
// lessons, so their URLs already went to the track page; once the slots left the
// module catalogue, legacy-system-redirects.mjs no longer lists them, and this
// does. The NES curriculum is now a skill tree in code198x/docs:
// platforms/nintendo-entertainment-system/curriculum.md.
export const retiredNesSlots = {
  'nintendo-entertainment-system': {
    assembly: [
      'crate-escape',
      'fracture-point',
      'pellet-panic',
      'fangs-for-the-memory',
      'thunder-run',
      'pixel-plains',
      'ion-trail',
      'crypt-crawler',
      'gridlock',
      'iron-assault',
      'pavement-justice',
      'tarmac-terror',
      'echoes-of-eponium',
      'requiem-for-a-mapper',
    ],
  },
};

export const nesSlotRetirementRedirects = Object.fromEntries(
  Object.entries(retiredNesSlots).flatMap(([platform, tracks]) =>
    Object.entries(tracks).flatMap(([track, slugs]) => {
      const path = `/${platform}/${track}`;
      const destination = `/systems${path}`;
      return slugs.flatMap((slug) => [
        [`${path}/${slug}`, destination],
        [`/systems${path}/${slug}`, destination],
      ]);
    }),
  ),
);
