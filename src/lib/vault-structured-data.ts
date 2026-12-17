/**
 * The schema.org description of a Vault entry, for search engines and other tools.
 *
 * It repeats what the entry records and adds nothing, so it has two rules.
 * A type is a claim: where a category mixes kinds of thing, the subject stays a plain Thing.
 * A date needs evidence: one is left out unless the entry's `sources` names a source for it.
 *
 * Source notes stay out. They hold quotations and working remarks, not the citation.
 */
type Json = Record<string, unknown>;

interface Source {
  ref?: string;
  title?: string;
  kind?: string;
  date?: string;
  issue?: number | string;
}

export interface VaultFacts {
  title: string;
  summary: string;
  category: string;
  platforms?: string[];
  sources?: Record<string, Source[]>;
  ended_as?: string;
  [field: string]: unknown;
}

interface Site {
  /** https://code198x.com */
  url: string;
  /** Vault entry id to its title, for the publications that `sources` refers to. */
  titles: Map<string, string>;
  platformNames: Record<string, string>;
  /** The day this entry last changed, when the build knows it. */
  changed?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Drops empty values, so a fact the entry lacks is absent rather than null. */
const present = (object: Json): Json =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0)));

function subject(data: VaultFacts, platformNames: Site['platformNames']): Json {
  const year = (field: string) =>
    typeof data[field] === 'number' && data.sources?.[field]?.length ? String(data[field]) : undefined;
  const { title: name } = data;

  switch (data.category) {
    case 'people':
      // An entry can be about two people who worked under one name.
      if (/ (Brothers|Sisters|Twins)$/.test(name)) return { '@type': 'Thing', name };
      return { '@type': 'Person', name, birthDate: year('born'), deathDate: year('died') };
    case 'companies':
    case 'groups':
      // `ended` also covers being bought or renamed, which isn't being dissolved.
      return { '@type': 'Organization', name, foundingDate: year('founded'), dissolutionDate: data.ended_as === 'dissolved' ? year('ended') : undefined };
    case 'magazines':
      return { '@type': 'Periodical', name, startDate: year('founded'), endDate: year('ended') };
    case 'games':
      return {
        '@type': 'VideoGame',
        name,
        datePublished: year('released'),
        gamePlatform: data.platforms?.filter((id) => id !== 'cross-platform').map((id) => platformNames[id] ?? id.replaceAll('-', ' ')),
      };
    case 'demos':
      return { '@type': 'CreativeWork', name, datePublished: year('released') };
    case 'tools':
    case 'software':
      return { '@type': 'SoftwareApplication', name, datePublished: year('released') };
    case 'languages':
      return { '@type': 'ComputerLanguage', name };
    // In these three, an entry with no release year can be about a whole field or range.
    case 'emulators':
      return data.released ? { '@type': 'SoftwareApplication', name, datePublished: year('released') } : { '@type': 'Thing', name };
    case 'books':
      return data.released ? { '@type': 'Book', name, datePublished: year('released') } : { '@type': 'Thing', name };
    case 'systems':
      return data.introduced ? { '@type': 'ProductModel', name, releaseDate: year('introduced') } : { '@type': 'Thing', name };
    case 'hardware':
      // Some titles are headlines: "SID: The Sound of the C64", "Inside the VIC-II".
      return { '@type': 'Thing', name: name.replace(/^Inside the /, '').split(': ')[0] };
    default:
      return { '@type': 'Thing', name };
  }
}

function citation(source: Source, { url, titles }: Site): Json | string | undefined {
  // "1991 (Fall)" is a date to a reader, but only its year is one to a machine.
  const datePublished = source.date?.match(/^\d{4}(-\d\d){0,2}(?=$| )/)?.[0];
  const page = source.ref && `${url}/vault/${source.ref}/`;
  const title = source.ref ? titles.get(source.ref) : source.title;
  if (!title) return undefined;

  if (source.ref?.startsWith('magazines/')) {
    const magazine = { '@type': 'Periodical', '@id': `${page}#subject`, name: title, url: page };
    if (!source.issue && !datePublished) return magazine;
    const [year, month] = datePublished?.split('-') ?? [];
    const which = source.issue ? `issue ${source.issue}` : month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
    return present({
      '@type': 'PublicationIssue',
      name: `${title}, ${which}`,
      issueNumber: source.issue === undefined ? undefined : String(source.issue),
      datePublished,
      isPartOf: magazine,
    });
  }

  const name = source.issue ? `${title}, issue ${source.issue}` : title;
  // A machine examined directly isn't a published work.
  if (source.kind === 'hardware') return name;
  const book = source.ref?.startsWith('books/') || source.kind === 'book' || source.kind === 'modern-book';
  return present({ '@type': book ? 'Book' : 'CreativeWork', '@id': page && `${page}#subject`, name, url: page, datePublished });
}

export function vaultStructuredData(id: string, data: VaultFacts, site: Site): Json {
  const url = `${site.url}/vault/${id}/`;
  // One source often supports several facts. It is cited once.
  const citations = new Map(
    Object.values(data.sources ?? {}).flat()
      .map((source) => citation(source, site))
      .filter((cited) => cited !== undefined)
      .map((cited) => [JSON.stringify(cited), cited]),
  );
  const publisher = { '@type': 'Organization', '@id': `${site.url}/#publisher`, name: "Code Like It's 198x", url: `${site.url}/` };

  return present({
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: data.title,
    description: data.summary,
    dateModified: site.changed,
    inLanguage: 'en-GB',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    publisher,
    isPartOf: { '@type': 'WebSite', '@id': `${site.url}/#website`, name: "Code Like It's 198x", url: `${site.url}/` },
    about: present({ ...subject(data, site.platformNames), '@id': `${url}#subject` }),
    citation: [...citations.values()],
  });
}

/** JSON for a script element. An escaped `<` can't close the element early. */
export const scriptJson = (value: Json) => JSON.stringify(value).replaceAll('<', '\\u003c');
