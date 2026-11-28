// 게임이 부르는 서버 함수들. 화면은 이 함수만 쓴다. 실패하면 NetError(code)를 던진다(client.ts).
// 길과 규칙은 server/src/index.ts.

import { TIME } from '../data/time.ts';
import { getToken, request, setToken, type RequestOptions } from './client.ts';
import type {
  Friend,
  FriendList,
  JoinResult,
  LotteryState,
  Me,
  Message,
  Profile,
  PushItem,
  PushSubscriptionJson,
  Reward,
  SaveBlob,
  Session,
  ShareResult,
  SignupResult,
  Snapshot,
  StoredSnapshot,
} from './types.ts';

const keep = <T extends Session>(s: T): T => {
  setToken(s.token);
  return s;
};

// ───────────── 계정 ─────────────

/**
 * 간단 가입: 아이디(로그인용, 남에게 안 보임)·닉네임(친구에게 보임, 겹쳐도 됨)·비밀번호. 이메일 없음.
 * 칸마다 검사는 validate.ts(서버도 같은 규칙으로 다시 본다). 복구 코드는 이때 한 번만 온다.
 * gameDate는 지금 게임 날짜(지금 상태 올리기 빠르기 검사의 기준).
 * 초대 링크로 들어온 손님이면 같은 계정에 아이디가 붙는다(받은 선물·친구 그대로).
 * 오류: 'bad-login-id' 'login-id-taken' 'bad-nickname' 'bad-password' 'password-same-as-id' (칸 아래 글은 validate.ts의 fieldTextOf)
 */
export async function signup(loginId: string, nickname: string, password: string, gameDate?: string, options?: RequestOptions): Promise<SignupResult> {
  return keep(await request<SignupResult>('POST', '/api/signup', { loginId, nickname, password, gameDate }, options));
}

/** 그 아이디를 쓸 수 있나 (규칙에 맞고 겹치지 않나). 가입 창이 입력하는 동안 묻는다 */
export async function loginIdAvailable(loginId: string, options?: RequestOptions): Promise<boolean> {
  return (await request<{ available: boolean }>('GET', `/api/login-id/${encodeURIComponent(loginId)}`, undefined, options)).available;
}

/** 로그인 (다른 기기에서 이어 하기). 아이디는 대소문자 상관없음. 오류: 'wrong-login' 'too-many-tries'(15분) */
export async function login(loginId: string, password: string, options?: RequestOptions): Promise<Session> {
  return keep(await request<Session>('POST', '/api/login', { loginId, password }, options));
}

export async function logout(): Promise<void> {
  try {
    await request('POST', '/api/logout', {});
  } finally {
    setToken(null);
  }
}

/** 복구 코드로 비밀번호 다시 정하기 (띄어쓰기·하이픈은 상관없음). 다른 기기의 로그인은 끊긴다.
 *  오류: 'wrong-code' 'bad-password' 'password-same-as-id' 'too-many-tries' */
export async function recover(loginId: string, recoveryCode: string, newPassword: string, options?: RequestOptions): Promise<Session> {
  return keep(await request<Session>('POST', '/api/recover', { loginId, recoveryCode, newPassword }, options));
}

/** 손님 계정 (초대 링크로 들어와 가입 없이 시작한 사람). nickname은 시작 화면에서 쓴 이름(규칙에 안 맞으면 비워 둔다) */
export async function guest(nickname?: string): Promise<Session> {
  return keep(await request<Session>('POST', '/api/guest', { nickname }));
}

export const me = (options?: RequestOptions): Promise<Me> => request<Me>('GET', '/api/me', undefined, options);

/** 아바타 색 고르기 (0~7) */
export const setColor = (color: number): Promise<Me> => request<Me>('PUT', '/api/me', { color });

/** 닉네임 바꾸기 (친구에게 보이는 이름). 오류: 'bad-nickname' */
export const setNickname = (nickname: string): Promise<Me> => request<Me>('PUT', '/api/me', { nickname });

/** 복구 코드를 4자씩 띄워 보여 준다 ("K7QM 2X9P W4TB") */
export const formatRecoveryCode = (code: string): string => code.replace(/(.{4})(?=.)/g, '$1 ');

// ───────────── 이어 하기 ─────────────

/** 서버에 있는 저장 받기. 없으면 null */
export async function downloadSave(): Promise<SaveBlob | null> {
  try {
    return await request<SaveBlob>('GET', '/api/save');
  } catch (e) {
    if ((e as { code?: string }).code === 'not-found') return null;
    throw e;
  }
}

/**
 * 저장 올리기. baseRev를 주면 서버가 그 판일 때만 덮는다(다른 기기가 먼저 올렸으면 'conflict', detail.rev·savedAt).
 * 처음 올리면 baseRev 0. 안 주면 그냥 덮는다.
 */
/** world: 어느 세상의 저장인가(TIME.startDate). 서버는 지금 세상이 아니면 받지 않는다(옛 판의 게임이 새 세상을 덮지 않게) */
export const uploadSave = (data: string, baseRev?: number): Promise<{ rev: number; savedAt: number }> => request('PUT', '/api/save', { data, baseRev, world: TIME.startDate });

// ───────────── 친구 ─────────────

/** 친구 목록 (추가한 순서)과 사람마다 최신 한 장 */
export const friends = async (): Promise<Friend[]> => (await request<FriendList>('GET', '/api/friends')).friends;

/** 친구 코드로 찾아보기 (추가 전 카드). 없으면 null */
export async function lookupFriend(code: string): Promise<Profile | null> {
  try {
    return await request<Profile>('GET', `/api/friends/lookup/${encodeURIComponent(code)}`);
  } catch (e) {
    if ((e as { code?: string }).code === 'not-found') return null;
    throw e;
  }
}

/** 친구 코드로 서로 추가. 오류: 'not-found' 'self' 'already-friends' */
export const addFriend = (code: string): Promise<Friend> => request<Friend>('POST', '/api/friends', { code });

/** 친구 코드 모양 (6자, 0·O·1·I 없는 대문자·숫자) */
export const isFriendCode = (s: string): boolean => /^[2-9A-HJ-NP-Z]{6}$/.test(s);

/** 접속 신호 (게임 화면이 보이는 동안 1분마다. 3분 안에 신호가 있으면 친구에게 "접속 중") */
export const presence = async (): Promise<void> => void (await request('POST', '/api/presence', {}));

/** 친구에게 내 기록 보이기 (끄면 친구에게 이름만 보인다) */
export const setPublic = (pub: boolean): Promise<Me> => request<Me>('PUT', '/api/me', { pub });

/** 친구 끊기: 서로의 목록에서 빠지고 메시지도 지워진다 */
export const unfriend = async (code: string): Promise<void> => void (await request('DELETE', `/api/friends/${encodeURIComponent(code)}`));

/** 차단: 친구에서 빠지고, 서로 메시지·코드로 추가가 안 된다 */
export const block = async (code: string): Promise<void> => void (await request('POST', '/api/blocks', { code }));

/** 차단 풀기 (다시 코드로 추가할 수 있다. 저절로 친구가 되지는 않는다) */
export const unblock = async (code: string): Promise<void> => void (await request('DELETE', `/api/blocks/${encodeURIComponent(code)}`));

/** 내가 차단한 사람 */
export const blocks = async (): Promise<Profile[]> => (await request<{ blocked: Profile[] }>('GET', '/api/blocks')).blocked;

/**
 * 그 친구와의 메시지 (오래된 것부터). after를 주면 그 번호보다 새것만, read면 그 친구가 보낸 것을 읽은 것으로.
 * 오류: 'not-friends'
 */
export async function messages(code: string, opt: { after?: number; read?: boolean } = {}): Promise<Message[]> {
  const q = new URLSearchParams();
  if (opt.after) q.set('after', String(opt.after));
  if (opt.read) q.set('read', '1');
  const s = q.toString();
  return (await request<{ messages: Message[] }>('GET', `/api/messages/${encodeURIComponent(code)}${s ? `?${s}` : ''}`)).messages;
}

/** 메시지 보내기 (1~40자, 줄바꿈 없음, 친구끼리만). 오류: 'bad-message' 'not-friends' 'too-many'(도배) */
export const sendMessage = (code: string, text: string): Promise<Message> => request<Message>('POST', `/api/messages/${encodeURIComponent(code)}`, { text });

// ───────────── 내 지금 상태 한 장 ─────────────

/**
 * 내 지금 상태 한 장 올리기 (게임이 열려 있을 때. 만들기는 snapshot.ts의 snapshotOf).
 * 서버에는 최신 한 장만 남고, 게임 시각이 앞의 것보다 이르면 두지 않는다(kept: false).
 * 오류: 'not-trading-day', 'too-fast'(게임 날짜가 현실 시간으로 갈 수 있는 것보다 앞섰다: 시계 조작)
 */
export const postSnapshot = (snap: Snapshot): Promise<{ kept: boolean; savedAt: number | null }> => request('PUT', '/api/snapshot', { ...snap, world: TIME.startDate });

/** 서버에 있는 내 최신 한 장. 없으면 null */
export async function mySnapshot(): Promise<StoredSnapshot | null> {
  try {
    return await request<StoredSnapshot>('GET', '/api/snapshot');
  } catch (e) {
    if ((e as { code?: string }).code === 'not-found') return null;
    throw e;
  }
}

// ───────────── 초대와 복권 ─────────────

/** 초대 링크: <게임 주소>?invite=<내 코드> */
export function inviteLink(code: string, base = typeof location !== 'undefined' ? location.origin + location.pathname : ''): string {
  return `${base}?invite=${code}`;
}

/** 초대 링크로 들어왔으면 그 코드 */
export function inviteCodeFrom(search = typeof location !== 'undefined' ? location.search : ''): string | null {
  const c = new URLSearchParams(search).get('invite')?.toUpperCase() ?? null;
  return c && isFriendCode(c) ? c : null;
}

/** 초대장을 보냈다 (공유 시트가 닫힌 뒤). 오늘 남은 장이 있으면 복권 한 장(결과는 서버가 이미 뽑았다) */
export const shareInvite = (): Promise<ShareResult> => request<ShareResult>('POST', '/api/invite/share', {});

/** 오늘 받은·남은 복권과 아직 가계부에 넣지 않은 복권 */
export const lottery = (): Promise<LotteryState> => request<LotteryState>('GET', '/api/lottery');

/** 복권을 받았다 (당첨금을 가계부에 넣은 뒤). 한 번만 된다(두 번째는 'conflict') */
export const claimTicket = (id: number): Promise<{ ok: true; prize: number }> => request('POST', `/api/lottery/${id}/claim`, {});

/**
 * 초대 링크로 시작했다 (첫 출근). 로그인이 없으면 손님 계정을 먼저 만든다.
 * 둘 다 같은 종목 1주를 받고 서로 친구가 된다. 오류: 'not-found' 'self' 'already-joined' 'too-late'
 */
export async function joinByInvite(code: string, nickname?: string): Promise<JoinResult> {
  if (!getToken()) await guest(nickname);
  return request<JoinResult>('POST', '/api/invite/join', { code });
}

/** 아직 계좌에 넣지 않은 선물 (친구가 시작해서 받은 주식) */
export const rewards = async (): Promise<Reward[]> => (await request<{ rewards: Reward[] }>('GET', '/api/rewards')).rewards;

/** 선물을 계좌에 넣었다. 한 번만 된다 */
export const claimReward = (id: number): Promise<{ ok: true }> => request('POST', `/api/rewards/${id}/claim`, {});

// ───────────── 닫아 둔 동안의 알림 (V3-5) ─────────────

/** 서버의 VAPID 공개 열쇠 (브라우저 푸시 구독에 넣는다). 서버에 열쇠가 없으면 '' */
export const pushKey = async (): Promise<string> => (await request<{ key: string }>('GET', '/api/push/key')).key;

/** 이 기기의 푸시 구독을 이 로그인에 붙인다 (로그아웃하면 서버가 함께 지운다) */
export const pushSubscribe = async (sub: PushSubscriptionJson): Promise<void> => void (await request('PUT', '/api/push/sub', sub));

/** 이 기기의 푸시 구독을 뗀다 (알림 끔) */
export const pushUnsubscribe = async (endpoint: string): Promise<void> => void (await request('DELETE', '/api/push/sub', { endpoint }));

/** 앞으로 보낼 알림 계획을 통째로 바꾼다 (이미 보낸 이름표는 서버가 기억해 다시 보내지 않는다) */
export const pushPlan = async (items: PushItem[]): Promise<void> => void (await request('PUT', '/api/push/plan', { items }));
