// Keep links to the retired Amiga and C64 planned-game slots useful. The slots never
// had lessons, so their URLs already went to the track page; once the slots left
// the module catalogues, legacy-system-redirects.mjs no longer lists them, and
// this does. Both curricula are now skill trees in code198x/docs:
// platforms/commodore-amiga/curriculum.md and platforms/commodore-64/curriculum.md.
export const retiredCommodoreSlots = {
  'commodore-amiga': {
    assembly: [
      'exodus',
      'shatter-point',
      'copper-dma',
      'signal',
      'ascent',
      'crypt',
      'gobble',
      'wanderer',
      'onslaught',
      'highway',
      'parallax',
      'brawler',
      'fortress',
      'echoes-of-the-ancients',
      'ascension-the-guru-meditation',
    ],
    amos: [
      'star-catcher',
      'crate-stack',
      'space-swarm',
      'bounce-back',
      'warren',
      'dungeon-doors',
      'knight-watch',
      'scroll-quest',
      'nomad',
      'block-drop',
    ],
    blitz: [
      'flashpoint',
      'gridlock',
      'tarmac',
      'star-drift',
      'ballistic',
      'skyfire',
      'slipstream',
    ],
  },
  'commodore-64': {
    basic: [
      'gridlock',
      'codebreaker',
      'meet-the-vic-ii',
      'glyph',
      'sidestep',
      'nibbler',
      'bouncer',
      'treasure-map',
      'quizmaster',
      'vectors',
      'cascade',
      'soundsmith',
      'raster',
      'salvage-run',
      'dungeon',
      'trackside',
      'showtime',
      'glide-pt1',
      'glide-pt2',
      'strongroom-pt1',
      'strongroom-pt2',
      'clash',
      'conductor',
      'homestead',
      'masterwork',
    ],
    assembly: [
      'platform-panic',
      'maze-raider',
      'brick-basher',
      'night-raid',
      'velocity',
      'hornet',
      'sid-symphony',
      'catacombs',
      'raster-rider',
      'maelstrom',
      'deephold',
      'tumbledown',
      'mega-blaster',
      'knuckle',
      'strata',
    ],
  },
};

export const commodoreSlotRetirementRedirects = Object.fromEntries(
  Object.entries(retiredCommodoreSlots).flatMap(([platform, tracks]) =>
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
