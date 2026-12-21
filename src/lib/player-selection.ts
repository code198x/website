import catalog from '../../public/emulators/catalog.json';

type PlayerEntry = {
  id: string;
  aliases: readonly string[];
  variants: readonly { id: string }[];
  variantAliases?: Readonly<Record<string, string | undefined>>;
};

export function playerSelection(system: string) {
  return selectPlayer(system, catalog);
}

export function selectPlayer<Entry extends PlayerEntry>(system: string, entries: readonly Entry[]) {
  const matches = entries.filter(entry => entry.id === system || entry.aliases.includes(system));
  if (system === 'tandy-coco') {
    // Older bundles list the CoCo under Dragon. Select the original CoCo
    // explicitly in either catalogue and prefer its own family when present.
    const supportsCoCo = (entry: Entry) =>
      entry.variants.some(variant => variant.id === 'coco1');
    const entry = matches.find(entry => entry.id === system && supportsCoCo(entry))
      ?? matches.find(supportsCoCo);
    return { entry, variant: entry ? 'coco1' : undefined };
  }

  const entry = matches[0];
  const variant = Object.entries(entry?.variantAliases ?? {}).find(([alias]) => alias === system)?.[1];
  return { entry, variant };
}
