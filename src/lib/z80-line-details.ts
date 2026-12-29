import type { SourceLocation } from './assembly-diagnostics';
import type { Analysis } from './pasmonext-analysis-client';

type Span = { file?: number; line: number; offset: number; length: number };
type Cycle = Omit<Span, 'length'> & {
  base: number;
  page_cross: number;
  branch_taken: number;
  bounds?: { min: number; max: number | null };
};
export type Listing = {
  origin?: number;
  reserved_prefix?: number;
  bytes: number[];
  debug?: { lines?: Span[]; cycles?: Cycle[] };
};

type Row = {
  address: number;
  bytes: number[];
  timing?: { min: number; max: number | null };
};

const locationKey = ({ file, line }: SourceLocation) => `${file ?? ''}:${line}`;
const spanKey = ({ file, line, offset }: Omit<Span, 'length'>) => `${file ?? 0}:${line}:${offset}`;
const hex = (value: number, digits: number) => value.toString(16).toUpperCase().padStart(digits, '0');

/** Index the assembler's spans through the same include map as its diagnostics. */
export function listingRows(result: Listing, locations: SourceLocation[]): Map<string, Row[]> {
  const rows = new Map<string, Row[]>();
  const origin = result.origin;
  if (origin == null || !Number.isInteger(origin) || !result.debug?.lines) return rows;
  const cycles = new Map((result.debug.cycles ?? []).map(cycle => [spanKey(cycle), cycle]));
  for (const span of result.debug.lines) {
    if (span.file && span.file !== 0) continue;
    const location = locations[span.line - 1];
    const start = span.offset - (result.reserved_prefix ?? 0);
    const end = start + span.length;
    if (!location || !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > result.bytes.length) continue;
    const cycle = cycles.get(spanKey(span));
    const timing = cycle?.bounds ?? (cycle && {
      min: cycle.base,
      max: cycle.base + cycle.page_cross + cycle.branch_taken,
    });
    const key = locationKey(location);
    const row = { address: origin + start, bytes: result.bytes.slice(start, end), timing };
    const existing = rows.get(key);
    if (existing) existing.push(row);
    else rows.set(key, [row]);
  }
  return rows;
}

export function installLineDetails(root: HTMLElement, editors: HTMLTextAreaElement[], rootFile: string) {
  const panel = root.querySelector<HTMLElement>('.sandbox-line-details');
  if (!panel) return;
  const title = panel.querySelector<HTMLElement>('h3')!;
  const output = panel.querySelector<HTMLElement>('.sandbox-line-output')!;
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-line-details]');
  let selected: SourceLocation | undefined;
  let rows: Map<string, Row[]> | undefined;
  let help: Analysis | undefined;

  function render() {
    if (!selected) return;
    title.textContent = `${selected.file ?? rootFile}, line ${selected.line}`;
    output.replaceChildren();
    const spans = rows?.get(locationKey(selected));
    if (!spans?.length) {
      output.textContent = rows
        ? 'There are no emitted bytes for this line.'
        : 'Check assembly to see the address, bytes and timing for this draft.';
      return;
    }
    const list = document.createElement('ul');
    for (const span of spans) {
      const item = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = `$${hex(span.address, 4)}  ${span.bytes.map(byte => hex(byte, 2)).join(' ')}`;
      const timing = span.timing;
      const duration = !timing ? 'CPU timing unavailable' : timing.max === null ? `${timing.min} or more T-states`
        : timing.min === timing.max ? `${timing.min} T-states` : `${timing.min}–${timing.max} T-states, depending on the path`;
      item.append(code, document.createTextNode(` · ${duration}`));
      list.append(item);
    }
    output.append(list);
    const uri = selected.file ?? rootFile;
    const file = help?.files.find(item => item.uri === uri);
    const source = editors.find(editor => (editor.dataset.filename ?? rootFile) === uri);
    if (!file || !source) return;
    const encoder = new TextEncoder();
    const lines = source.value.split('\n');
    const prefix = lines.slice(0, selected.line - 1).join('\n') + (selected.line > 1 ? '\n' : '');
    const start = encoder.encode(prefix).length;
    const end = start + encoder.encode(lines[selected.line - 1] ?? '').length;
    for (const hover of file.hovers) {
      if (hover.bytes.start < start || hover.bytes.start >= end) continue;
      const note = document.createElement('p');
      const syntax = document.createElement('code');
      syntax.textContent = hover.syntax;
      note.append(syntax, document.createTextNode(` · ${hover.summary} `));
      const match = hover.reference.match(/^(.*): (https:\/\/\S+)$/);
      if (match) {
        const link = document.createElement('a');
        link.textContent = match[1];
        link.href = match[2];
        note.append(link);
      } else note.append(hover.reference);
      output.append(note);
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const file = button.dataset.lineDetails || undefined;
      const editor = editors.find(item => item.dataset.filename === file);
      if (!editor) return;
      selected = { file, line: editor.value.slice(0, editor.selectionStart).split('\n').length };
      panel.hidden = false;
      render();
      title.focus();
    });
  }
  return {
    update(result?: Listing, locations: SourceLocation[] = []) {
      rows = result && listingRows(result, locations);
      help = undefined;
      render();
    },
    setHelp(analysis: Analysis) {
      help = analysis;
      render();
    },
  };
}
