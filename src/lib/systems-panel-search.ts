/** The part of the Systems panel that runs in the browser: the index's shape and the match. */

/** One searchable system, with short keys because every page may fetch the list. */
export interface PanelIndexEntry {
  /** href */ h: string;
  /** name */ n: string;
  /** year */ y: number;
  /** maker */ m: string;
  /** type */ t: string;
  /** status label */ l: string;
  /** has lessons */ a: boolean;
  /** lower-case text the box matches against */ q: string;
}

/** The matches for what was typed, in the index's own order (lessons first). */
export function searchPanel(index: PanelIndexEntry[], typed: string): PanelIndexEntry[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index.filter((entry) => words.every((w) => entry.q.includes(w)));
}
