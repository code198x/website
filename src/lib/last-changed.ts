import { execFileSync } from 'node:child_process';

/**
 * The day each file under a folder last changed, from Git: path to "2026-11-26".
 * Empty in a shallow clone, where every file would seem to have changed in the newest commit.
 */
export function lastChanged(folder: string): Map<string, string> {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const dates = new Map<string, string>();
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() === 'true') return dates;
    let day = '';
    // Newest first, so a file's first mention is its last change. Without renames, Git needs no file contents,
    // which the deploy's clone doesn't have.
    for (const line of git('log', '--no-renames', '--relative', '--format=@%cs', '--name-only', '-z', '--', folder).split(/[\0\n]/)) {
      if (line.startsWith('@')) day = line.slice(1);
      else if (line && !dates.has(line)) dates.set(line, day);
    }
  } catch {
    // Not a Git checkout, such as a downloaded archive. The pages go without the date.
  }
  return dates;
}

/** "2026-11-26" as "26 November 2026", whatever time zone the build runs in. */
export const longDate = (day: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
