import { lifeMarkets } from '../data/lifeMarkets.ts';
import { LIFE_RULESET, type LifeEnrollment } from '../engine/lifeVerification.ts';

/** Separate from the legacy social API and its account token. */
export function lifeServerUrl() {
  if (import.meta.env?.MODE !== 'chapters' || !globalThis.location) return '';
  const host = location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return import.meta.env.VITE_SERVER_URL || 'http://' + host + ':8787';
  return host === 'stuck-again-today.dhplay.workers.dev' ? 'https://stuck-again-today-api.dhplay.workers.dev' : '';
}

export async function enrollLife(): Promise<LifeEnrollment | undefined> {
  const base = lifeServerUrl();
  if (!base) return;
  try {
    const response = await fetch(base + '/api/life-runs', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ruleset: LIFE_RULESET, marketVersions: lifeMarkets.map(m => m.dataVersion) }),
      signal: AbortSignal.timeout(4000) });
    if (!response.ok) return;
    const result = await response.json();
    if (result.ruleset === LIFE_RULESET && typeof result.runId === 'string' && typeof result.token === 'string')
      return { runId: result.runId, token: result.token };
  } catch { /* A new offline game still starts locally. */ }
}
