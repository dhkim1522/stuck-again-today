// 친구·계정·초대 복권·메시지의 "서버 쪽 일"을 한 곳에 모은다 (V3-3, 기획서 7장 "V3 세부 기획"·"친구 화면").
// 화면(Friends.tsx, Lottery.tsx, Account.tsx, JoinCard.tsx)은 이 파일의 social만 부른다.
//
// 구현은 둘: 서버 주소(VITE_SERVER_URL, 개발 서버면 localhost:8787)가 있으면 진짜 서버(socialServer.ts → src/net),
// 없으면 이 브라우저 안의 가짜 자료(socialLocal.ts. 플레이 아티팩트와 화면 확인 주소 #1410-…는 늘 가짜).
// - 바뀌는 일(가입·로그인·친구 추가·복권·보상 받기)은 Promise로 돌려준다(서버에 다녀와야 하니까).
// - 화면이 바로 그려야 하는 것(내 계정, 친구 목록, 남은 복권, 받을 보상)은 가까이 둔 사본을 동기로 읽고, 바뀌면 subscribe로 알린다.
// - 친구들의 모습(friendSnapshots)은 각자 마지막으로 게임을 한 때 올린 것. 내 것은 화면이 내 계좌에서 직접 만들고 postSnapshot으로 올린다.

import type { GameTime } from '../engine/clock.ts';
import { hasServer } from '../net/config.ts';
import { devMode } from './game.ts';
import { localSocial } from './socialLocal.ts';
import { serverSocial } from './socialServer.ts';

/** 친구에게 보이는 나·친구 */
export interface Profile {
  /** 닉네임 = 친구에게 보이는 이름 (아이디는 로그인에만 쓰고 남에게 보이지 않는다) */
  name: string;
  /** 친구 코드 6자 (헷갈리는 0·O·1·I를 뺀 대문자와 숫자) */
  code: string;
  /** 아바타 바탕색 */
  color: string;
}

export interface Friend extends Profile {
  /** 친구가 된 차례 (작을수록 먼저) */
  added: number;
  /** 친구가 기록을 보이게 해 두었나 (끄면 이름만: 접속·금액·종목을 모른다) */
  pub: boolean;
  /** 접속 중 (게임 화면을 보고 있다) */
  online: boolean;
  /** 마지막 접속 (이 기기 시계 ms). 비공개거나 아직 모르면 null */
  seen: number | null;
  /** 이 친구가 보낸 메시지 중 안 읽은 수 */
  unread: number;
  /** 그중 가장 늦은 것 (위쪽 알림 한 줄 "은빈: 나 또 물렸어") */
  last: { id: string; text: string; at: number } | null;
}

/**
 * 친구 화면에 보이는 한 사람의 모습 (사용자 결정 2026-11-15·16): 그 사람이 마지막으로 게임을 한 때의
 * 보유 금액(주식 평가 금액), 누적 수익률, 보유 종목과 종목별 평균 매수가·수익률. 오늘의 한 줄·그날 매매는 없다.
 */
export interface FriendSnapshot {
  /** 언제 기준인지 (현실 시각 ms) */
  at: number;
  /** 보유 금액: 주식 평가 금액 (원) */
  stocks: number;
  /** 누적 수익률 (투자로 번 돈 ÷ 처음 현금) */
  invest: number;
  /** 보유 종목과 종목별 수익률 (평균 매수가 대비)·평균 매수가(원, 예전 기록에는 없다), 평가 금액이 큰 순 */
  holdings: { stock: string; rate: number; avg?: number }[];
}

/** 1:1 메시지 하나 */
export interface ChatMessage {
  id: string;
  /** 내가 보낸 것 */
  mine: boolean;
  text: string;
  /** 보낸 때 (이 기기 시계 ms) */
  at: number;
  /** 받는 사람이 읽었나 */
  read: boolean;
  /** 서버에 가는 중 (보내자마자 말풍선을 먼저 띄운다) */
  pending?: boolean;
}

/** 메시지 보내기: 됐다 / 글이 규칙에 안 맞다 / 너무 빨리 많이(도배) / 이제 친구가 아니다 / 서버에 닿지 않는다 */
export type SendResult = 'ok' | 'invalid' | 'too-many' | 'gone' | 'offline';

/** 긁는 즉석 복권 한 장 (뽑기는 서버가 한다) */
export interface Ticket {
  /** 받았다고 알릴 때 (claimTicket) */
  id: string;
  /** 당첨금 (원, 0은 꽝) */
  prize: number;
  /** 한 줄 번호 (src/data/lottery.ts의 lose·win에서) */
  line: number;
  /** 오늘 몇 장째 */
  nth: number;
  /** 표에 찍는 일련번호 "1211-0007" */
  serial: string;
}

/** 친구가 실제로 시작해 둘 다 받는 주식 1주 */
export interface JoinReward {
  id: string;
  /** inviter: 내가 초대한 친구가 시작했다 / invitee: 내가 초대받아 시작했다 */
  side: 'inviter' | 'invitee';
  friend: Profile;
  /** 받을 종목 id (서버가 고른다) */
  stock: string;
}

/** 서버에 닿지 않을 때(offline: 연결이 안 됨)와 너무 많이 틀려 잠깐 막혔을 때(locked) */
export type NetTrouble = 'offline' | 'locked';

export type SignupResult = { ok: true; recovery: string } | { ok: false; reason: 'taken' | 'invalid' | 'offline' };

/** 로그인·새 비밀번호: 됐다 / 아이디나 비밀번호(복구 코드)가 다르다 / 그 밖의 사정 */
export type LoginResult = 'ok' | 'wrong' | NetTrouble;

export interface SocialApi {
  /** 진짜 서버인가 (가짜 자료면 false. 이어 하기 저장은 서버일 때만) */
  readonly server: boolean;
  /** 지금 로그인한 내 계정 (없으면 null. 초대 링크로 들어와 아직 가입하지 않은 손님도 null) */
  me(): Profile | null;
  /** 그 아이디를 쓸 수 있나 (겹치지 않나, 대소문자 구분 없이). 가입 창이 입력하는 동안 묻는다. 서버에 닿지 않으면 null(모름) */
  idAvailable(id: string): Promise<boolean | null>;
  /** 간단 가입: 아이디(로그인용)·닉네임(친구에게 보이는 이름)·비밀번호. 성공하면 복구 코드(12자, 한 번만 보여 준다) */
  signup(id: string, nickname: string, password: string): Promise<SignupResult>;
  /** 이어 하기 (다른 기기) */
  login(id: string, password: string): Promise<LoginResult>;
  /** 이 기기에서 지문 로그인(패스키)을 쓸 수 있나 */
  canPasskey(): Promise<boolean>;
  /** 이 기기에 지문 로그인이 있나 (이어 하기의 "지문으로 로그인" 단추) */
  hasPasskey(): boolean;
  addPasskey(): Promise<boolean>;
  loginPasskey(): Promise<boolean>;
  /** 비밀번호를 잊었을 때: 복구 코드로 새 비밀번호 ('wrong'은 아이디나 복구 코드가 다름) */
  resetPassword(id: string, recovery: string, password: string): Promise<LoginResult>;
  /** 로그아웃 (설정의 기록 탭). 이 기기의 게임 기록과 지문 로그인은 남는다. 서버에 닿지 않아도 이 기기에서는 나간다 */
  logout(): Promise<void>;

  /** 친구 목록 (추가한 차례) */
  friends(): Friend[];
  /** 코드로 사람 찾기 (친구 추가 탭). 없거나 차단한 사이면 null */
  lookup(code: string): Promise<Profile | null>;
  addFriend(code: string): Promise<Friend | null>;
  /**
   * 친구들의 마지막 모습 (친구 코드 → 모습, 아직 한 번도 안 올렸거나 비공개면 null).
   * now는 내 게임 시각: 가짜 자료가 같은 세상에서 값을 만들 때만 쓴다(서버는 쓰지 않는다)
   */
  friendSnapshots(now: GameTime): Promise<Record<string, FriendSnapshot | null>>;
  /** 친구 창이 열려 있다/닫혔다: 열린 동안은 친구 목록(접속·안 읽은 메시지)을 더 자주 받는다 */
  watchFriends(on: boolean): void;
  /** 친구 끊기 (서로의 목록에서 빠지고 메시지도 지워진다) */
  unfriend(code: string): Promise<boolean>;
  /** 차단 (친구에서 빠지고, 서로 메시지·코드로 추가가 안 된다) */
  block(code: string): Promise<boolean>;
  /** 차단 풀기 (다시 코드로 추가할 수 있다. 저절로 친구가 되지는 않는다) */
  unblock(code: string): Promise<boolean>;
  /** 내가 차단한 사람 (가까이 둔 사본. 나 탭을 열 때 loadBlocked) */
  blocked(): Profile[];
  loadBlocked(): Promise<void>;
  /** 친구에게 내 기록 보이기 (기본 켬. 끄면 친구에게 이름만) */
  isPublic(): boolean;
  setPublic(on: boolean): Promise<boolean>;

  /** 그 친구와의 메시지 (오래된 것부터). 아직 받지 않았으면 null */
  messages(code: string): ChatMessage[] | null;
  /** 대화를 열었다(code)/닫았다(null): 열린 동안 몇 초마다 새 메시지를 받고, 받은 것은 읽은 것으로 */
  openChat(code: string | null): void;
  /** 메시지 보내기 (1~40자, 줄바꿈 없음) */
  sendMessage(code: string, text: string): Promise<SendResult>;
  /**
   * 내 모습을 친구들이 볼 수 있게 올린다 (게임을 하는 동안 가끔, 매매·결산 뒤). t는 기준 게임 시각.
   * 보이는 값이 그대로면 몇 분에 한 번만 다시 올린다(언제 기준인지만 새로)
   */
  postSnapshot(s: FriendSnapshot, t: GameTime): Promise<void>;
  /** 초대장 주소 */
  inviteUrl(code: string): string;

  /** 오늘 남은 복권 (서버는 한국 날짜로 센다. date는 가짜 자료만 쓰는 게임 날짜) */
  ticketsLeft(date: string): number;
  /** 초대장을 보냈다: 복권 한 장 (오늘 다 받았으면 null) */
  takeTicket(date: string): Promise<Ticket | null>;
  /** 긁기 전에 창이 닫혀(새로 고침 등) 아직 받지 않은 복권. 친구 칸을 열면 이어서 긁는다 */
  unclaimedTicket(): Ticket | null;
  /** 복권을 받았다 (당첨금은 화면이 가계부에 넣은 뒤). 한 장은 한 번만 */
  claimTicket(id: string): Promise<void>;

  /** 초대장 주소(?invite=코드)로 처음 시작했다: 초대한 사람과 나 둘 다 주식 1주, 서로 친구. name은 시작 화면에서 쓴 이름 */
  acceptInvite(code: string, name: string): Promise<void>;
  /** 아직 받지 않은 시작 보상 */
  joins(): JoinReward[];
  /** 보상을 받았다 (게임 계좌에는 화면이 넣는다) */
  claimJoin(id: string): Promise<void>;

  /** 위의 동기 값이 바뀌면 부른다. 돌려준 함수로 끊는다 */
  subscribe(f: () => void): () => void;
  /** 바뀔 때마다 1씩 는다 (React useSyncExternalStore) */
  version(): number;
}

/** 지금 쓰는 구현: 서버 주소가 있으면 서버, 없거나 화면 확인 주소면 가짜 자료 */
export const social: SocialApi = hasServer() && !devMode ? serverSocial : localSocial;

/** 친구 코드 글자: 헷갈리는 0·O·1·I를 뺀 대문자와 숫자 */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 친구 코드 칸에 쓴 글을 고친다 (대문자로, 코드 글자만, 6자까지) */
export function cleanCode(s: string): string {
  return [...s.toUpperCase()].filter((c) => CODE_CHARS.includes(c)).join('').slice(0, 6);
}
