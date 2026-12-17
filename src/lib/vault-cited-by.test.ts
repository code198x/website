import { expect, it } from 'vitest';
import { byTitle, citedBy, type CitingArticle } from './vault-cited-by';

const article = (id: string, title: string, sources = '', data: Partial<CitingArticle['data']> = {}): CitingArticle =>
  ({ id, body: `Text about *CRASH* issue 9.\n\n<Sources>\n\n${sources}\n\n</Sources>`, data: { title, category: id.split('/')[0], reviewed: true, ...data } });
const publications = [
  article('magazines/crash-magazine', 'CRASH', '- *CRASH* issue 1, February 1984.'),
  article('magazines/computer-and-video-games', 'Computer & Video Games'),
  article('magazines/ace-magazine', 'ACE Magazine'),
  article('magazines/the-games-machine', 'The Games Machine'),
  article('magazines/the-games-machine-italy', 'The Games Machine (Italy)'),
  article('books/mapping', 'Mapping the Commodore 64'),
];
const cites = (sources: string, data?: Partial<CitingArticle['data']>) =>
  [...citedBy([...publications, article('games/g', 'G', sources, data)])].filter(([, by]) => by.some(({ id }) => id === 'games/g')).map(([id]) => id);

it('finds a citation in the written sources or in the frontmatter, once', () => {
  expect(cites('- *CRASH* issue 12, January 1985, p. 16.')).toEqual(['magazines/crash-magazine']);
  expect(cites('', { sources: { released: [{ ref: 'magazines/crash-magazine' }] } })).toEqual(['magazines/crash-magazine']);
  const both = citedBy([...publications, article('games/g', 'G', '- *CRASH* 12, and *CRASH* 13.', { sources: { released: [{ ref: 'magazines/crash-magazine' }] } })]);
  expect(both.get('magazines/crash-magazine')).toHaveLength(1);
});
it('knows a title by the ways articles write it', () => {
  expect(cites('- *Computer and Video Games* issue 21.')).toEqual(['magazines/computer-and-video-games']);
  expect(cites('- *ACE* issue 3.')).toEqual(['magazines/ace-magazine']);
  expect(cites('- *[CRASH](/vault/magazines/crash-magazine)*, May 1986.')).toEqual(['magazines/crash-magazine']);
  expect(cites('- Sheldon Leemon, *Mapping the Commodore 64*.')).toEqual(['books/mapping']);
});
it('tells two magazines with one name apart', () => {
  expect(cites('- *The Games Machine* (Italy) issue 61.')).toEqual(['magazines/the-games-machine-italy']);
  expect(cites('- *The Games Machine* issue 2.')).toEqual(['magazines/the-games-machine']);
});
it('does not count a mention, an article about itself, or an article nobody has checked', () => {
  expect(cites('- A web page, for the *CRASH* score.')).toEqual([]);
  expect(cites('')).toEqual([]);
  expect(citedBy(publications).size).toBe(0);
  expect(cites('- *CRASH* issue 12.', { reviewed: false })).toEqual([]);
});
it('files a title under its first real word', () => {
  expect([article('a', 'The Hobbit'), article('b', 'Elite'), article('c', 'A Mind')].sort(byTitle).map(({ id }) => id)).toEqual(['b', 'a', 'c']);
});
