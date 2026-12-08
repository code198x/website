/** The Systems panel's search list, fetched the first time its box is used. */
import type { APIRoute } from 'astro';
import { panelIndex } from '../../lib/systems-panel';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await panelIndex()), { headers: { 'Content-Type': 'application/json' } });
