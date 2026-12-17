"""Say which published programs differ between two builds of the code samples.

Usage: compare-sample-builds.py OLD NEW REPORT

OLD and NEW are output folders from build-artefacts.sh. Writes a Markdown report, and prints how many programs
were added, removed or changed.
"""
import collections, sys
from pathlib import Path


def files(folder: Path) -> dict[str, bytes]:
    found = {p.relative_to(folder).as_posix(): p.read_bytes() for p in folder.rglob('*') if p.is_file()}
    if not found:
        sys.exit(f'{folder} has no files, so there is nothing to compare')
    return found


def report(old: dict[str, bytes], new: dict[str, bytes]) -> tuple[int, str]:
    differ = [(name, 'removed' if name not in new else 'added' if name not in old else 'changed')
              for name in sorted(old | new) if old.get(name) != new.get(name)]
    if not differ:
        return 0, f'No published program changes. All {len(new):,} files are the same with both versions.\n'
    machines = collections.Counter((name.split('/')[0], what) for name, what in differ)
    lines = [f'**{len(differ):,} of {len(old | new):,} published files differ.** Find out why before merging this.', '',
             '| Machine | Files |', '|---|---|',
             *(f'| {machine} | {n:,} {what} |' for (machine, what), n in sorted(machines.items())), '',
             '<details><summary>The files</summary>', '', *(f'- {what}: `{name}`' for name, what in differ[:400])]
    if len(differ) > 400:
        lines.append(f'- and {len(differ) - 400:,} more')
    return len(differ), '\n'.join([*lines, '', '</details>', ''])


if __name__ == '__main__':
    count, text = report(files(Path(sys.argv[1])), files(Path(sys.argv[2])))
    Path(sys.argv[3]).write_text(text)
    print(count)
