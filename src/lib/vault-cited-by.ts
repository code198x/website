/**
 * Which Vault articles cite each magazine and book that has its own entry.
 *
 * An article cites in two places: `sources` in its frontmatter, which supports particular
 * dates, and the written list inside <Sources>. Most citations are only in the second, so
 * a list built from the frontmatter alone would leave out about two articles in three.
 */
export interface CitingArticle {
  id: string;
  body?: string;
  data: {
    title: string;
    category: string;
    reviewed: boolean;
    sources?: Record<string, { ref?: string }[]>;
  };
}

/** Titles as the articles write them, where that differs from the entry's own. */
const ALSO_WRITTEN: Record<string, string> = {
  ace: 'magazines/ace-magazine',
  'c=hacking': 'magazines/c-hacking',
};

const PUBLICATION = /^(magazines|books)\//;
const normalise = (title: string) => title.toLowerCase().replaceAll('&', 'and').replaceAll('’', "'").replace(/\s+/g, ' ').trim();

/** Each publication's entry id, with the articles that cite it. Unreviewed articles aren't listed. */
export function citedBy<Article extends CitingArticle>(articles: Article[]): Map<string, Article[]> {
  const publications = new Map(Object.entries(ALSO_WRITTEN));
  for (const { id, data } of articles) if (PUBLICATION.test(id)) publications.set(normalise(data.title), id);

  const index = new Map<string, Article[]>();
  for (const article of articles) {
    if (!article.data.reviewed) continue;
    const cited = new Set(Object.values(article.data.sources ?? {}).flat().map(({ ref }) => ref ?? '').filter((ref) => PUBLICATION.test(ref)));

    for (const [, written] of (article.body ?? '').matchAll(/<Sources[^>]*>([\s\S]*?)<\/Sources>/g)) {
      // *CRASH*, or *[CRASH](/vault/…)*, and what follows it up to the next title.
      for (const [, title, rest] of written.matchAll(/\*\[?([^*[\]\n]+)(?:\]\([^)\n]*\))?\*(?=([^*\n]{0,60}))/g)) {
        // "(Italy)" tells one magazine from another with the same name.
        const edition = rest.match(/^ (\([^)]*\))/)?.[1];
        const id = (edition && publications.get(normalise(`${title} ${edition}`))) || publications.get(normalise(title));
        // A magazine with no issue or date after it is being mentioned: "the *Famitsu* score".
        if (id && (id.startsWith('books/') || /\d/.test(rest))) cited.add(id);
      }
    }

    cited.delete(article.id);
    for (const id of cited) index.set(id, [...(index.get(id) ?? []), article]);
  }
  return index;
}

const sortKey = (title: string) => title.replace(/^(The|A|An) /, '');
export const byTitle = (a: CitingArticle, b: CitingArticle) => sortKey(a.data.title).localeCompare(sortKey(b.data.title), 'en-GB', { numeric: true });
