/**
 * What the Systems panel in the masthead shows and searches.
 *
 * The panel never lists every system: it names the ones with lessons and the
 * ones prioritised next, and finds the rest by search. So its size does not
 * grow with the catalogue.
 */
import { getCollection } from 'astro:content';
import { getAllManufacturers, getAllPlatforms, getSpotColour, type Platform } from './platforms';
import { systemStatus } from './system-directory';
import type { PanelIndexEntry } from './systems-panel-search';

const TRACK_LABELS: Record<string, string> = {
  machine: 'The machine',
  basic: 'BASIC',
  assembly: 'Assembly',
  amos: 'AMOS',
  blitz: 'Blitz',
};
const TRACK_ORDER = Object.keys(TRACK_LABELS);
const TIER_RANK: Record<string, number> = { live: 0, next: 1, planned: 2, edge: 3, beyond: 4 };

export interface PanelSystem {
  href: string;
  name: string;
  year: number;
  maker: string;
  ink?: string;
  tracks: Array<{ label: string; href: string }>;
}

const byRank = (a: Platform, b: Platform) =>
  TIER_RANK[a.data.tier] - TIER_RANK[b.data.tier] || a.data.navOrder - b.data.navOrder || a.data.name.localeCompare(b.data.name);

async function makerNames() {
  return new Map((await getAllManufacturers()).map((m) => [m.id, m.data.shortName]));
}

export async function panelSystems() {
  const [platforms, makers, modules] = await Promise.all([getAllPlatforms(), makerNames(), getCollection('modules')]);
  const tracksFor = (id: string) =>
    modules
      .filter((m) => m.data.platform === id && m.data.track && TRACK_LABELS[m.data.track])
      .map((m) => m.data.track as string)
      .sort((a, b) => TRACK_ORDER.indexOf(a) - TRACK_ORDER.indexOf(b))
      .map((track) => ({ label: TRACK_LABELS[track], href: `/systems/${id}/${track}` }));
  const shape = (p: Platform): PanelSystem => ({
    href: `/systems/${p.id}`,
    name: p.data.name,
    year: p.data.year,
    maker: makers.get(p.data.manufacturer ?? '') ?? '',
    ink: getSpotColour(p),
    tracks: tracksFor(p.id),
  });
  const sorted = [...platforms].sort(byRank);
  return {
    total: platforms.length,
    live: sorted.filter((p) => p.data.tier === 'live').map(shape),
    next: sorted.filter((p) => p.data.tier === 'next').map(shape),
    makers: new Set(platforms.map((p) => p.data.manufacturer).filter(Boolean)).size,
    regions: new Set(platforms.map((p) => p.data.region)).size,
  };
}

export async function panelIndex(): Promise<PanelIndexEntry[]> {
  const [platforms, makers] = await Promise.all([getAllPlatforms(), makerNames()]);
  return [...platforms].sort(byRank).map((p) => {
    const d = p.data;
    const maker = makers.get(d.manufacturer ?? '') ?? '';
    return {
      h: `/systems/${p.id}`,
      n: d.name,
      y: d.year,
      m: maker,
      t: d.type,
      l: systemStatus[d.tier].label,
      a: d.tier === 'live',
      q: [d.name, d.shortName, maker, d.year, d.type, d.cpu, d.cpuArchitecture, d.region].filter(Boolean).join(' ').toLowerCase(),
    };
  });
}
