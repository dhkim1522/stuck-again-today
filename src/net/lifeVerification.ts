import { CURRENT_LIFE_MARKET_GENERATOR, LIFE_RULESET, type LifeEnrollment } from '../engine/lifeVerification.ts';
import { request } from './client.ts';

// 싱글 게임으로 바꾸며 랭킹·로그인·서버 전송을 껐다. 단위 검사(vitest)에서만 로컬 주소로 다시 켠다.
const LIFE_SERVER_ENABLED = import.meta.env?.VITEST === 'true';

/** Separate from the legacy social API and its account token. Empty means the run stays on this device. */
export function lifeServerUrl() {
  if (!LIFE_SERVER_ENABLED || import.meta.env?.MODE !== 'chapters' || !globalThis.location) return '';
  const host = location.hostname;
  return host === 'localhost' || host === '127.0.0.1'
    ? import.meta.env.VITE_SERVER_URL?.replace(/\/+$/, '') || 'http://' + host + ':8787' : '';
}

export interface LifeRankingEntry {
  rank: number;
  nickname: string;
  finalNetWorth: number;
}

export interface LifeRankings {
  total: number;
  entries: LifeRankingEntry[];
  me: LifeRankingEntry | null;
}

export function claimLifeRun(runId: string, proof: string, connection: { base: string; token: string }) {
  return request<{ runId: string; finalNetWorth: number }>('POST', '/api/life-runs/' + encodeURIComponent(runId) + '/claim',
    { token: proof }, connection);
}

export function rankLifeRun(runId: string, proof: string, connection: { base: string; token: string }) {
  return request<{ runId: string; finalNetWorth: number }>('POST', '/api/life-runs/' + encodeURIComponent(runId) + '/rank',
    { token: proof }, connection);
}

export async function lifeRankStatus(base: string, runId: string, proof: string) {
  const status = await request<{ completed: boolean; claimed: boolean; ranked: boolean }>('POST',
    '/api/life-runs/' + encodeURIComponent(runId) + '/rank-status', { token: proof }, { base, token: null });
  if (typeof status?.completed !== 'boolean' || typeof status.claimed !== 'boolean' || typeof status.ranked !== 'boolean') {
    throw new Error('Invalid rank status');
  }
  return status;
}

function isRankingEntry(row: LifeRankingEntry) {
  return row && Number.isSafeInteger(row.rank) && row.rank > 0 && typeof row.nickname === 'string' &&
    Number.isSafeInteger(row.finalNetWorth);
}

export async function fetchLifeRankings(base: string, token: string | null) {
  const ranking = await request<LifeRankings>('GET', '/api/life-rankings', undefined, { base, token });
  if (!ranking || !Number.isSafeInteger(ranking.total) || ranking.total < 0 || !Array.isArray(ranking.entries) ||
      !ranking.entries.every(isRankingEntry) || (ranking.me !== null && !isRankingEntry(ranking.me))) {
    throw new Error('Invalid ranking response');
  }
  return ranking;
}

/** Pending publication binds to this exact session without storing another copy of its token. */
export async function lifeRankSession(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function enrollLife(): Promise<LifeEnrollment | undefined> {
  const base = lifeServerUrl();
  if (!base) return;
  try {
    const response = await fetch(base + '/api/life-runs', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ruleset: LIFE_RULESET, marketGenerator: CURRENT_LIFE_MARKET_GENERATOR }),
      signal: AbortSignal.timeout(4000) });
    if (!response.ok) return;
    const result = await response.json() as Partial<Record<keyof LifeEnrollment | 'ruleset' | 'marketGenerator', unknown>> | null;
    if (result?.ruleset !== LIFE_RULESET || result.marketGenerator !== CURRENT_LIFE_MARKET_GENERATOR) return;
    const { runId, token, runSeed } = result;
    if (typeof runId !== 'string' || runId.length !== 36 || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId) ||
        typeof token !== 'string' || token.length !== 43 || !/^[A-Za-z0-9_-]+$/.test(token) ||
        typeof runSeed !== 'string' || runSeed.length !== 32 || !/^[0-9a-f]+$/.test(runSeed)) return;
    return { runId, token, runSeed };
  } catch { /* A new offline game still starts locally. */ }
}
