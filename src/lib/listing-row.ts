/**
 * The Spectrum's listing parser names the row of the text it stopped on
 * ("line 1: missing closing quotation mark"). A learner reads BASIC line
 * numbers, so name the line by its number when the row has one, and say
 * "row" otherwise, as the BBC Micro's lessons do (bbc-run.ts).
 */
export function nameTheLine(message: string, source: string): string {
  const found = /^line (\d+): ([\s\S]*)$/.exec(message);
  if (!found) return message;
  const [, row, said] = found;
  const number = /^\s*(\d+)/.exec(source.split('\n')[Number(row) - 1] ?? '')?.[1];
  const usable = number !== undefined && Number(number) >= 1 && Number(number) <= 9999;
  // A repeated line is about two rows with one number, so only the row says which.
  if (usable && !/^line \d+ appears twice/.test(said)) return `Line ${Number(number)}: ${said}`;
  return `Row ${row} of your listing: ${said}`;
}
