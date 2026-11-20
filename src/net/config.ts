// 서버 주소. 빌드할 때 VITE_SERVER_URL(.env.local이나 Cloudflare Pages 환경 변수)로 정한다.
// 없으면: 개발 서버(npm run dev)를 이 컴퓨터(localhost)에서 열었으면 로컬 서버 http://localhost:8787, 아니면 서버 없음
// (게임은 src/ui/social.ts의 가짜 자료로 돈다. 플레이 아티팩트와 vite preview 화면 확인이 그렇다).

import { chapterEdition } from '../edition.ts';
let override: string | null | undefined;

function fromEnv(): string | undefined {
  try {
    // Node(시험)에서는 import.meta.env가 없다
    return import.meta.env?.VITE_SERVER_URL as string | undefined;
  } catch {
    return undefined;
  }
}

/** 개발 서버(vite dev)에서 돌고 있나 */
function devServer(): boolean {
  try {
    return !!import.meta.env?.DEV;
  } catch {
    return false;
  }
}

/** 서버 주소 (끝의 / 없이). 서버가 없으면 '' */
export function serverUrl(): string {
  if (chapterEdition) return '';
  if (override !== undefined) return override ?? '';
  const env = fromEnv();
  if (env) return env.replace(/\/+$/, '');
  const host = typeof location !== 'undefined' ? location.hostname : '';
  if (devServer() && (host === 'localhost' || host === '127.0.0.1')) return `http://${host}:8787`;
  return '';
}

/** 서버 주소를 바꾼다 (시험용. null이면 서버 없음, undefined면 처음 규칙으로) */
export function setServerUrl(url: string | null | undefined): void {
  override = url === undefined ? undefined : url === null ? null : url.replace(/\/+$/, '');
}

/** 서버를 쓸 수 있나 (주소가 있나) */
export function hasServer(): boolean {
  return serverUrl() !== '';
}
