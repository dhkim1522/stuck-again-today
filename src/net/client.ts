// 서버 부르기: 세션 토큰 보관, JSON 요청, 오류, 서버 시각.

import { serverUrl } from './config.ts';
import type { ErrorCode, ServerTime } from './types.ts';

/** 서버가 돌려준 오류 (code는 types.ts의 ErrorCode). 서버가 없으면 'offline', 연결이 안 되면 'network' */
export class NetError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly status = 0,
    /** 오류와 함께 온 값 (저장 conflict의 rev 등) */
    readonly detail: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

// ───────────── 세션 토큰 보관 ─────────────

export interface TokenStore {
  get(): string | null;
  set(token: string | null): void;
}

export const TOKEN_KEY = 'stuck-again-today:session';

/** 브라우저 저장 (막혀 있으면 이번 창에서만 기억) */
function browserStore(): TokenStore {
  let mem: string | null = null;
  let memoryOnly = false;
  return {
    get() {
      if (memoryOnly) return mem;
      try {
        return localStorage.getItem(TOKEN_KEY);
      } catch {
        return mem;
      }
    },
    set(token) {
      mem = token;
      try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
        memoryOnly = false;
      } catch {
        // 저장이 막혔으면 이번 창에서만
        memoryOnly = true;
      }
    },
  };
}

/** 메모리에만 (시험용) */
export function memoryStore(): TokenStore {
  let t: string | null = null;
  return { get: () => t, set: (v) => void (t = v) };
}

let store: TokenStore | null = null;
const tokens = () => (store ??= browserStore());

/** 토큰 보관 방법을 바꾼다 (시험에서 여러 사람을 흉내 낼 때) */
export function setTokenStore(s: TokenStore): void {
  store = s;
}

export const getToken = (): string | null => tokens().get();
export const setToken = (t: string | null): void => tokens().set(t);
/** 로그인되어 있나 (토큰이 있나. 서버가 끊었을 수도 있다) */
export const loggedIn = (): boolean => !!getToken();

// ───────────── 요청 ─────────────

let devNow: number | null = null;
/** 로컬 서버(DEV_CLOCK=1)의 시각을 바꿔 부른다 (시험용. null이면 진짜 시각) */
export function setDevNow(ms: number | null): void {
  devNow = ms;
}

const TIMEOUT_MS = 10_000;

export interface RequestOptions {
  base?: string;
  token?: string | null;
}

export async function request<T>(method: string, path: string, body?: unknown, options?: RequestOptions): Promise<T> {
  const base = options?.base ?? serverUrl();
  if (!base) throw new NetError('offline');
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = options?.token === undefined ? getToken() : options.token;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (devNow != null) headers['X-Dev-Now'] = String(devNow);
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : null;
  let res: Response;
  try {
    res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctrl?.signal });
  } catch {
    throw new NetError('network');
  } finally {
    if (timer) clearTimeout(timer);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // 본문이 JSON이 아니다
  }
  if (!res.ok) {
    const d = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
    // 서버가 토큰을 모르면(만료·로그아웃) 버린다
    if (res.status === 401 && d.error === 'need-login' && token === getToken()) setToken(null);
    throw new NetError((d.error as ErrorCode) ?? 'server', res.status, d);
  }
  return data as T;
}

// ───────────── 서버 시각 ─────────────

let offset = 0;
let synced = false;

/** 서버 시각을 받아 이 기기 시계와의 차이를 기억한다 */
export async function syncServerTime(): Promise<ServerTime & { offset: number }> {
  const sent = Date.now();
  const t = await request<ServerTime>('GET', '/api/time');
  const got = Date.now();
  offset = t.now - Math.round((sent + got) / 2);
  synced = true;
  return { ...t, offset };
}

/** 서버 시각으로 친 지금 (ms). syncServerTime 전에는 이 기기 시계 */
export function serverNow(): number {
  return Date.now() + offset;
}

/** 이 기기 시계가 서버보다 얼마나 빠른가 (ms, 음수면 느림). 아직 모르면 null */
export function clockSkew(): number | null {
  return synced ? -offset : null;
}
