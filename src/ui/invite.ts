// 이미 게임을 하던 사람이 친구의 초대 링크(?invite=코드)를 열었을 때 (메인 결정, 2026-11-15):
// 선물(주식 1주)은 없고(처음 시작한 사람만), 그 사람과 서로 친구가 된다. 가입 전이면 가입·로그인한 뒤에.
// 코드는 이 기기에 적어 두고(stuck-again-today:invite) 계정이 생기면 친구 추가를 한다. 주소에서는 바로 지운다.

import type { Friend, SocialApi } from './social.ts';

const KEY = 'stuck-again-today:invite';
/** 친구 추가가 안 되면(없는 코드, 끊김) 이만큼 해 보고 버린다 */
const TRIES = 3;

interface Pending {
  code: string;
  tries: number;
}

function read(): Pending | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Pending | null;
  } catch {
    return null;
  }
}

function write(p: Pending | null): void {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    // 저장 공간이 없으면 이번 창에서만 (아래 followInvite가 바로 해 본다)
  }
}

/** 아직 친구로 잇지 못한 초대 코드 */
export const pendingInvite = (): string | null => read()?.code ?? null;

/** 하던 사람이 초대 링크를 열었다: 코드를 적어 둔다 (새 코드면 처음부터 다시 해 본다) */
export function rememberInvite(code: string): void {
  write({ code, tries: 0 });
}

let busy = false;

/**
 * 적어 둔 초대 코드의 사람과 서로 친구가 된다. 계정이 없으면(가입 전·손님) 그대로 두고 나중에 다시.
 * 됐으면 그 친구, 아니면 null
 */
export async function followInvite(api: SocialApi): Promise<Friend | null> {
  const p = read();
  const me = api.me();
  if (!p || !me || busy) return null;
  if (p.code === me.code) {
    write(null);
    return null;
  }
  busy = true;
  try {
    const f = await api.addFriend(p.code);
    write(f || p.tries + 1 >= TRIES ? null : { code: p.code, tries: p.tries + 1 });
    return f;
  } finally {
    busy = false;
  }
}
