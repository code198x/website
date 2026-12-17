import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { lastChanged, longDate } from './last-changed';

const home = process.cwd();
let folder: string;
const git = (day: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], {
  env: { ...process.env, GIT_COMMITTER_DATE: `${day}T12:00:00Z`, GIT_AUTHOR_DATE: `${day}T12:00:00Z` }, stdio: 'pipe',
});
const commit = (day: string, files: Record<string, string>) => {
  for (const [name, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(name), { recursive: true }); fs.writeFileSync(name, text); }
  git(day, 'add', '.'); git(day, 'commit', '-qm', day);
};
beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'last-changed-'));
  process.chdir(folder);
  git('2026-01-01', 'init', '-q');
  commit('2026-01-02', { 'vault/a.mdx': 'a', 'vault/é b.mdx': 'b', 'other.txt': 'o' });
  commit('2026-03-04', { 'vault/a.mdx': 'a, changed' });
});
afterEach(() => { process.chdir(home); fs.rmSync(folder, { recursive: true, force: true }); });

it('gives the newest change to each file', () => {
  expect(Object.fromEntries(lastChanged('vault'))).toEqual({ 'vault/a.mdx': '2026-03-04', 'vault/é b.mdx': '2026-01-02' });
});
it('gives no dates rather than wrong ones when the history is cut short', () => {
  git('2026-03-04', 'clone', '-q', '--depth', '1', `file://${folder}`, 'shallow');
  process.chdir('shallow');
  expect(lastChanged('vault').size).toBe(0);
});
it('writes a date as people do', () => expect(longDate('2026-11-06')).toBe('6 November 2026'));
