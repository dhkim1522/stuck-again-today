// 요청·응답 도구: JSON, 오류, CORS(토큰은 Authorization 머리말로만 오가서 쿠키가 없다 → 모든 출처 허용).

import type { ErrorCode } from '../../src/net/types.ts';

export interface Env {
  DB: D1Database;
  VERIFY_LIVES?: string;
  LIFE_MARKETS?: Fetcher;
  /** 패스키의 RP ID = 게임 주소의 도메인 (예: stuck-again-today.pages.dev, 로컬은 localhost) */
  RP_ID: string;
  RP_NAME?: string;
  /** 결과 올리기 빠르기 검사 (시간). '0'이면 끔. 없으면 rules.ts의 값 */
  PACE_HOURS?: string;
  /** '1'이면 X-Dev-Now 머리말로 서버 시각을 바꿀 수 있다 (로컬 시험 전용, .dev.vars에만 둔다) */
  DEV_CLOCK?: string;
  /** 닫아 둔 동안의 알림(push.ts): VAPID 공개 열쇠(wrangler.toml), 비밀 열쇠(wrangler secret, 저장소에 없음), 연락처(게임 주소) */
  VAPID_PUBLIC?: string;
  VAPID_PRIVATE?: string;
  VAPID_SUBJECT?: string;
}

export interface Ctx {
  req: Request;
  env: Env;
  db: D1Database;
  now: number;
  url: URL;
}

export type Handler = (c: Ctx, params: string[]) => Promise<Response>;

export type RegisterRoute = (method: string, path: string, handler: Handler) => void;

export const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}

export const fail = (status: number, code: ErrorCode, message?: string): never => {
  throw new HttpError(status, code, message);
};

export const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Dev-Now',
  'Access-Control-Max-Age': '86400',
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
}

export function errorResponse(e: HttpError): Response {
  return json({ error: e.code, message: e.message }, e.status);
}

/** JSON 본문 (크기 제한) */
export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 64_000): Promise<T> {
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) fail(413, 'too-big');
  try {
    const v = JSON.parse(text) as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(400, 'bad-request');
    return v as T;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    return fail(400, 'bad-request', 'JSON이 아니다');
  }
}

/** 서버의 지금. 로컬 시험(DEV_CLOCK=1)에서만 X-Dev-Now 머리말을 따른다 */
export function nowOf(req: Request, env: Env): number {
  if (env.DEV_CLOCK === '1') {
    const h = Number(req.headers.get('X-Dev-Now'));
    if (h > 0) return h;
  }
  return Date.now();
}

export function bearer(req: Request): string | null {
  const h = req.headers.get('Authorization');
  const m = h?.match(/^Bearer ([A-Za-z0-9_-]{20,100})$/);
  return m ? m[1]! : null;
}
