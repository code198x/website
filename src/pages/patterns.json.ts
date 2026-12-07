import { getCollection } from 'astro:content';

// The agent-facing index of the pattern library: one JSON row per pattern
// carrying the selection metadata an implementer (human or agent) needs
// before opening any page. Generated from the content collections at build
// time, so it cannot drift from the pages it summarises.
export async function GET() {
  const entries = await getCollection('patterns');
  const patterns = entries
    .map((entry) => ({
      id: entry.id,
      title: entry.data.title,
      platform: entry.data.platform,
      category: entry.data.category,
      difficulty: entry.data.difficulty,
      summary: entry.data.summary,
      evidence: entry.data.evidence ?? 'documented',
      ...(entry.data.evidence_note ? { evidence_note: entry.data.evidence_note } : {}),
      choose_when: entry.data.choose_when ?? [],
      costs: entry.data.costs ?? [],
      consider_instead: entry.data.consider_instead ?? [],
      tags: entry.data.tags ?? [],
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
  return new Response(JSON.stringify({ patterns }, null, 2) + '\n', {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
