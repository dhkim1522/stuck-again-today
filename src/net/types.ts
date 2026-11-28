// 게임과 서버(server/)가 주고받는 모양. 서버도 이 파일을 그대로 읽는다(한 곳에서만 고친다).

/** 친구에게 보이는 나 */
export interface Profile {
  id: number;
  /** 닉네임 (친구에게 보이는 이름, 겹쳐도 됨). 초대 링크로 들어온 손님이 이름을 안 줬으면 null. 아이디는 남에게 보이지 않는다 */
  nickname: string | null;
  /** 친구 코드 6자 (0·O·1·I 없음) */
  code: string;
  /** 아바타 색 번호 (0~7) */
  color: number;
}

export interface Me extends Profile {
  /** 아이디 (로그인용, 나에게만). 간단 가입 전(초대 링크로 들어온 손님)이면 null */
  loginId: string | null;
  /** 간단 가입을 했다 (아니면 초대 링크로 들어온 손님) */
  member: boolean;
  /** 이 계정에 패스키가 몇 개 */
  passkeys: number;
  /** 친구에게 내 기록 보이기 (끄면 친구에게 이름·색·코드만 간다) */
  pub: boolean;
}

export interface Session {
  token: string;
  me: Me;
}

export interface SignupResult extends Session {
  /** 복구 코드 12자 ("K7QM2X9PW4TB"). 이때 한 번만 보여 준다. 보여 줄 때는 4자씩 띄운다 */
  recoveryCode: string;
}

/** 서버 시각 */
export interface ServerTime {
  /** 서버의 지금 (ms) */
  now: number;
  /** 한국 날짜 'YYYY-MM-DD' */
  kstDate: string;
  /** 한국 시각, 그날 0시부터 센 분 */
  kstMinute: number;
}

export interface SaveBlob {
  /** 게임 저장(localStorage의 글 그대로) */
  data: string;
  /** 올릴 때마다 1씩 는다 */
  rev: number;
  /** 서버가 받은 때 (ms) */
  savedAt: number;
}

/** 보유 종목 하나 (수량·평단은 올리지 않는다) */
export interface SnapshotHolding {
  /** 종목 id (이름은 게임이 stocks.ts에서 찾는다) */
  stock: string;
  /** 그 종목의 수익률 (평가 금액 ÷ 산 금액 - 1, 0.12 = +12%) */
  rate: number;
  /** 평균 매수가 (원. 친구 화면, 사용자 결정 2026-11-16. 예전 게임이 올린 것에는 없다) */
  avg?: number;
}

/**
 * 내 지금 상태 한 장. 게임이 열려 있을 때 올리고, 친구는 사람마다 최신 한 장을 받는다(사용자 결정, 2026-11-15).
 * 현금·총자산·수량은 넣지 않는다. 종목마다 평균 매수가는 넣는다(친구 화면, 2026-11-16).
 */
export interface Snapshot {
  /** 보유 금액: 주식 평가 금액 (원) */
  held: number;
  /** 누적 수익률 (투자로 번 돈 ÷ 처음 현금) */
  totalRate: number;
  /** 보유 종목 (평가 금액이 큰 순) */
  holdings: SnapshotHolding[];
  /** 기준 게임 날짜 'YYYY-MM-DD' */
  date: string;
  /** 기준 게임 시각 (그날 0시부터 센 분) */
  minute: number;
}

/** 서버에 있는 한 장 (서버가 받은 때와 함께) */
export interface StoredSnapshot extends Snapshot {
  /** 서버가 받은 때 (ms, 서버 시각) */
  savedAt: number;
}

export interface Friend extends Profile {
  /** 친구가 된 때 (ms) */
  since: number;
  /** 친구가 기록을 보이게 해 두었나. 끄면 아래 online·seenAt·snapshot은 서버가 비워서 보낸다 */
  pub: boolean;
  /** 접속 중 (마지막 접속 신호가 3분 안) */
  online: boolean;
  /** 마지막 접속 신호 (서버 시각 ms, 비공개거나 아직 없으면 null) */
  seenAt: number | null;
  /** 이 친구의 최신 한 장 (아직 올린 적이 없거나 비공개면 null) */
  snapshot: StoredSnapshot | null;
  /** 이 친구가 보낸 메시지 중 내가 안 읽은 수 */
  unread: number;
  /** 그중 가장 늦은 것 (위쪽 알림 한 줄) */
  lastUnread: { id: number; text: string; at: number } | null;
}

/** 1:1 메시지 하나 */
export interface Message {
  id: number;
  /** 내가 보낸 것 */
  mine: boolean;
  text: string;
  /** 보낸 때 (서버 시각 ms) */
  at: number;
  /** 받는 사람이 읽었나 */
  read: boolean;
}

export interface FriendList {
  /** 추가한 순서 */
  friends: Friend[];
}

/** 즉석 복권 한 장. 결과는 서버가 뽑는다 */
export interface Ticket {
  id: number;
  /** 0이면 꽝 */
  prize: number;
  /** 한국 날짜 */
  date: string;
  /** 오늘 몇 장째 (1~5) */
  nth: number;
}

export interface LotteryState {
  /** 오늘 받은 장 수 */
  used: number;
  /** 오늘 남은 장 수 */
  left: number;
  /** 하루 몇 장까지 */
  perDay: number;
  /** 받았지만 아직 가계부에 넣지 않은 복권 */
  unclaimed: Ticket[];
}

export interface ShareResult {
  /** 오늘 남은 장이 없으면 null (공유만 됨) */
  ticket: Ticket | null;
  left: number;
}

/** 친구가 초대 링크로 시작해서 받은 주식 1주 */
export interface Reward {
  id: number;
  kind: 'join';
  /** 초대한 쪽이면 'inviter', 초대받은 쪽이면 'invitee' */
  role: 'inviter' | 'invitee';
  /** 받은 종목 id (둘이 같은 종목을 받는다) */
  stock: string;
  qty: number;
  /** 상대 */
  other: Profile;
  /** 서버가 정한 때 (ms) */
  at: number;
}

export interface JoinResult {
  inviter: Profile;
  reward: Reward;
}

/** 서버의 오류 이름표 */
export type ErrorCode =
  | 'offline'
  | 'network'
  | 'bad-request'
  | 'bad-login-id'
  | 'login-id-taken'
  | 'bad-nickname'
  | 'bad-password'
  | 'password-same-as-id'
  | 'wrong-login'
  | 'wrong-code'
  | 'too-many-tries'
  | 'need-login'
  | 'need-signup'
  | 'not-found'
  | 'not-completed'
  | 'self'
  | 'already-friends'
  | 'conflict'
  | 'too-big'
  | 'too-fast'
  | 'old-world'
  | 'not-trading-day'
  | 'already-joined'
  | 'too-late'
  | 'passkey-failed'
  | 'not-friends'
  | 'bad-message'
  | 'too-many'
  | 'server';

/**
 * 닫아 둔 동안의 알림 한 줄 (V3-5, 기획서 7장 "알림"). 게임 세상은 시드로 정해지고 창을 닫아 둔 동안에는 매매가 없어서,
 * 게임이 앞으로 며칠 동안 올 알림을 미리 계산해 올리고(src/ui/pushPlan.ts) 서버는 그때가 되면 한도·밤 규칙대로 보낸다.
 */
export interface PushItem {
  /** 같은 알림을 두 번 보내지 않는 이름표 ('n:<소식 id>', 'm:<종목>:<거래일>', 's:<거래일>', 'p:<YYYY-MM>') */
  key: string;
  /** 보낼 현실 시각 (서버 시계 ms) */
  at: number;
  kind: PushKind;
  /** 알림 한 줄 (앞말 "[주식] "은 서버가 붙인다) */
  body: string;
}

/** 보유 종목 소문·공식 발표 / ±10%·상하한가 / 20:00 결산 / 월급날 */
export type PushKind = 'news' | 'move' | 'settle' | 'payday';

/** 브라우저 푸시 구독 (PushSubscription.toJSON()에서 쓰는 것만) */
export interface PushSubscriptionJson {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}
