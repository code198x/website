import init, { inspect_pasmonext } from '@lang198x/lsp-web';
import type { AnalysisReply, AnalysisRequest } from './pasmonext-analysis-client';

let ready: Promise<unknown> | undefined;
self.onmessage = async ({ data }: MessageEvent<AnalysisRequest & { id: number }>) => {
  const { id, ...request } = data;
  try {
    await (ready ??= init());
    const result = inspect_pasmonext(JSON.stringify(request));
    if (!result) throw Error('The language analyser declined the source snapshot.');
    self.postMessage({ id, result: JSON.parse(result) } satisfies AnalysisReply);
  } catch (error) {
    self.postMessage({ id, error: String(error), fatal: true } satisfies AnalysisReply);
  }
};
