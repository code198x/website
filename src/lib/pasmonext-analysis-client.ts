import AnalysisWorker from './pasmonext-analysis-worker.ts?worker';
import type { SourceLocation } from './assembly-diagnostics';
import { workerJobs } from './worker-jobs';

type Range = { start: number; end: number };
type Diagnostic = { code: string; message: string; location?: [string, number] };
export type AnalysisRequest = {
  revision: number;
  files: { uri: string; text: string; revision: number }[];
  report?: { revision: number; diagnostics: Diagnostic[] };
};
export type Analysis = {
  revision: number;
  files: {
    uri: string;
    hovers: { bytes: Range; syntax: string; summary: string; reference: string }[];
    symbols: { name: string }[];
  }[];
  assembly: (Diagnostic & { explanation: string | null })[] | null;
};
export type AnalysisReply = { id: number; result: Analysis } | { id: number; error: string; fatal: boolean };

const send = workerJobs<AnalysisRequest, AnalysisReply>({
  create: () => new AnalysisWorker(),
  timeoutMs: 10_000,
  tooLong: 'Language help took too long.',
  stopped: 'Language help is unavailable.',
});

export async function analyzeDraft(revision: number, files: Record<string, string>, rootFile: string,
    failure?: { raw: unknown[]; locations: SourceLocation[] }) {
  const diagnostics = failure?.raw.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const { code, message, span } = item as { code?: unknown; message?: unknown; span?: { line?: unknown } };
    if (typeof code !== 'string' || typeof message !== 'string') return [];
    const location = typeof span?.line === 'number' ? failure.locations[span.line - 1] : undefined;
    const diagnostic: Diagnostic = { code, message };
    if (location) diagnostic.location = [location.file ?? rootFile, location.line];
    return [diagnostic];
  });
  const reply = await send({
    revision,
    files: Object.entries(files).map(([uri, text]) => ({ uri, text, revision })),
    report: diagnostics && { revision, diagnostics },
  });
  return 'result' in reply ? reply.result : undefined;
}

/** Offer one nearby current source label that the assembler has emitted before. */
export function suggestKnownLabel(message: string, built: Record<string, number>, labels: string[]) {
  const missing = message.match(/^Symbol '([A-Za-z_][A-Za-z0-9_]{3,})' is undefined$/)?.[1];
  if (!missing || labels.includes(missing)) return undefined;
  const candidates = [...new Set(labels)].filter(name => Object.hasOwn(built, name) && oneEditApart(missing, name));
  return candidates.length === 1 ? candidates[0] : undefined;
}

function oneEditApart(left: string, right: string): boolean {
  if (Math.abs(left.length - right.length) > 1 || left === right) return false;
  if (left.length > right.length) return oneEditApart(right, left);
  let index = 0;
  while (index < left.length && left[index] === right[index]) index++;
  if (left.length < right.length) return left.slice(index) === right.slice(index + 1);
  return left.slice(index + 1) === right.slice(index + 1) || (
    left[index] === right[index + 1] && left[index + 1] === right[index] &&
    left.slice(index + 2) === right.slice(index + 2)
  );
}
