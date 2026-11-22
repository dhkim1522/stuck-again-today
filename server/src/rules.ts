// 서버의 수치. 코드와 따로 둔다(기획서 7장 "V3 세부 기획").

import { NOTIFICATION_POLICY } from '../../src/data/notificationPolicy.ts';

/** 즉석 복권: 금액과 확률 (합 1). 평균 약 1만 4천 원 */
export const LOTTERY: { prize: number; p: number }[] = [
  { prize: 0, p: 0.5 },
  { prize: 5_000, p: 0.25 },
  { prize: 10_000, p: 0.15 },
  { prize: 50_000, p: 0.07 },
  { prize: 100_000, p: 0.025 },
  { prize: 1_000_000, p: 0.005 },
];

/** 초대장을 보내면 받는 복권: 하루(한국 날짜) 몇 장까지 */
export const TICKETS_PER_DAY = 5;

/** 친구가 시작했을 때 둘이 받는 주식 수 */
export const JOIN_GIFT_QTY = 1;

/** 초대 링크로 "시작"으로 치는 기간: 계정을 만든 뒤 이 날 수 안에 초대 링크를 눌러야 한다 (오래 한 사람이 남의 링크로 받지 못하게) */
export const JOIN_WINDOW_DAYS = 3;

/** 친구 코드에 쓰는 글자: 헷갈리는 0·O·1·I를 뺀 대문자와 숫자 (32자) */
export const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const FRIEND_CODE_LENGTH = 6;
/** 복구 코드 12자 (60비트) */
export const RECOVERY_CODE_LENGTH = 12;

/** 아이디·닉네임·비밀번호 규칙은 게임과 같이 쓰는 src/net/validate.ts */

/**
 * 비밀번호 해시 PBKDF2-SHA256 반복 수. Workers 무료판은 요청마다 CPU 10ms라 5만 번(약 7ms)으로 둔다.
 * 해시에 반복 수를 함께 적어 두므로, 유료판으로 바꿔 늘리면 다음 로그인 때 새 수로 다시 만든다.
 */
export const PBKDF2_ITERATIONS = 50_000;

/** 로그인·복구 코드를 이만큼 틀리면 잠깐 막는다 */
export const MAX_FAILS = 10;
export const FAIL_LOCK_MS = 15 * 60_000;

/** 세션 토큰 유효 기간 */
export const SESSION_DAYS = 400;

/** 패스키 등록·로그인 문제(challenge) 유효 시간 */
export const CHALLENGE_MS = 5 * 60_000;

/** 아바타 색 수 (0~7) */
export const COLORS = 8;

/** 지금 상태 한 장의 크기: 보유 종목 수, 종목 id 길이, 보유 금액 상한(원) */
export const SNAPSHOT_LIMITS = { holdings: 120, stock: 40, held: 1e15 };

/** 게임 저장 크기 (D1 한 줄은 2MB까지) */
export const SAVE_MAX_BYTES = 1_500_000;

/**
 * 지금 상태 올리기의 빠르기 검사(시계 조작 막기): 거래일 하나를 지나려면 현실 시간이 적어도 이만큼(시간) 걸린다.
 * 출근하기로 08:00에 장을 열고 20:00 결산 뒤 바로 자면 게임 12시간이고, 4배속이면 3시간(2026-11-17 배속 1·2·4배). 0이면 검사하지 않는다.
 * wrangler.toml의 PACE_HOURS가 이 값을 덮는다(설정의 테스트 탭으로 빨리 감는 동안은 0으로).
 */
export const PACE_HOURS = 3;
/** 빠르기 검사의 여유 (거래일) */
export const PACE_SLACK_DAYS = 2;

/**
 * 친구 화면 (기획서 7장 "친구 화면"):
 * - onlineMs: 마지막 접속 신호가 이 안이면 "접속 중" (게임은 화면이 보이는 동안 1분마다 보낸다)
 * - seenWriteMs: 접속 신호가 이보다 자주 오면 적지 않는다 (D1 쓰기 아끼기)
 * - keepPerPair·keepDays: 두 사람 사이의 메시지는 최근 이만큼만, 이 날 수가 지나면 지운다
 * 메시지 글자 수(40자)는 게임과 같이 쓰는 src/net/validate.ts의 MESSAGE_MAX
 */
export const FRIENDS = {
  onlineMs: 3 * 60_000,
  seenWriteMs: 50_000,
  keepPerPair: 100,
  keepDays: 90,
};

/** 도배 막기: 일마다 [창 안에서 몇 번까지, 창 길이 ms]. 넘으면 'too-many'(429) */
export const RATE: Record<'message' | 'messageHour' | 'lookup' | 'friend', [number, number]> = {
  /** 메시지 보내기: 1분에 10개, 한 시간에 120개 */
  message: [10, 60_000],
  messageHour: [120, 3_600_000],
  /** 친구 코드 찾기: 10분에 30번 (코드 마구 넣어 보기 막기) */
  lookup: [30, 10 * 60_000],
  /** 친구 추가·끊기·차단·풀기: 10분에 30번 */
  friend: [30, 10 * 60_000],
};

/**
 * 닫아 둔 동안의 알림 (V3-5, 기획서 7장 "알림"). 보내는 것과 한도는 켜 둔 동안의 알림(src/ui/notify.ts)과 같다.
 * - day: 하루(한국 날짜) 합쳐 / news: 그중 보유 종목 소문·공식 발표
 * - nightFrom·nightTo: 이 사이(한국 시각, 분)에는 보내지 않고 모았다가 아침에 "밤사이 소식 N개" 하나
 * - staleMs: 보낼 때가 이만큼 지났으면(서버가 멈췄던 동안 등) 보내지 않고 넘긴다
 * - ttlSec: 폰이 꺼져 있으면 푸시 서비스가 이만큼 들고 있다가 켜질 때 준다
 * - items·body·aheadMs: 계획 한 번에 올리는 줄 수, 한 줄 글자 수, 얼마나 먼 앞까지
 * - perRun·fetches: 한 번 돌 때(1분마다) 볼 사람 수와 보내는 요청 수 (무료판은 한 번에 바깥 요청 50개)
 * - subsPerUser: 한 사람의 기기 수
 */
export const PUSH = {
  ...NOTIFICATION_POLICY,
  staleMs: 30 * 60_000,
  ttlSec: 4 * 3600,
  items: 80,
  body: 160,
  aheadMs: 9 * 86_400_000,
  perRun: 20,
  fetches: 40,
  subsPerUser: 5,
};
