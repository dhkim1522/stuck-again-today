// 켜 둔 동안의 알림 글 (V2-2, 기획서 7장 "알림"). 보내는 때와 한도는 src/ui/notify.ts.
// 글의 규칙은 CONTENT_RULES.md.
//
// - title: 알림 맨 위 굵은 줄
// - prefix: 모든 알림 글 앞에 붙는 말
// - 나머지는 알림 한 줄. {…}는 보낼 때 바뀐다
//   - {stock}: 보유 종목 이름 / {tag}: 소식 딱지('소문', '공식 발표') / {title}: 소식 제목
//   - {change}: 등락률(예: +12.3%) / {pnl}: 오늘 손익(예: +12,000원, -3,000원) / {count}: 밤사이 못 보낸 알림 수
// - ask: 처음 20:00 결산을 닫은 뒤 한 번 묻는 카드(제목, 본문, 두 버튼)

export const NOTICES = {
  title: '오늘도 물렸다',
  prefix: '[개미증권] ',
  /** 보유 종목의 소문·공식 발표 */
  news: '보유한 {stock} {tag}: {title}',
  /** 보유 종목이 ±10% 넘게 움직였을 때 */
  move: '보유한 {stock} {change}. 일하던 손이 멈춥니다.',
  /** 보유 종목이 상한가 */
  upper: '보유한 {stock} 상한가. 사무실에서 소리 지르지 마세요.',
  /** 보유 종목이 하한가 */
  lower: '보유한 {stock} 하한가. 오늘 점심은 편의점으로.',
  /** 20:00 결산 */
  settle: '20:00 결산 도착. 오늘 {pnl}',
  /** 월급날 아침 */
  payday: '월급이 들어왔어요. 곧 스쳐 지나갈 예정이에요.',
  /** 신용 반대매매가 된 아침. {sold}: 팔린 것("로봇친구 120주", 여럿이면 "로봇친구 120주 외 1종목") */
  marginCall: '{sold} 반대매매됐어요. 아침부터 죄송해요.',
  /** 결산에서 신용 담보 부족. {ratio}: 담보 비율(예: 132%) */
  marginShort: '담보 비율 {ratio}. 내일 아침 8시에 대신 팔아 드릴 예정이에요.',
  /** 밤(23:00~07:00)에 모아 둔 것을 아침에 하나로 */
  night: '밤사이 소식 {count}개. 출근길에 보세요.',
  ask: {
    title: '알림 받을까요?',
    body: '가진 종목 소식과 20시 결산을 알려 드려요. 하루 4개까지, 밤사이 소식은 아침에 모아서.',
    yes: '받을래요',
    no: '안 받을래요',
  },
};

// 친구 (V3-3, 기획서 7장 "친구", "초대"). 화면은 src/ui/Friends.tsx, src/ui/JoinCard.tsx.
//
// - invite: 초대장을 보낼 때 기기 공유 시트에 넘기는 글. {name}: 내 아이디, {code}: 내 친구 코드. 주소(?invite=코드)는 뒤에 따로 붙는다
// - join: 초대한 친구가 실제로 시작했을 때(둘 다 주식 1주)
//   - alert: 폰이 열려 있을 때 위쪽 알림 한 줄. {name}: 친구 이름
//   - inviter: 초대한 쪽 카드 제목·본문. {name}{i}: 친구 이름과 이/가
//   - invitee: 초대받아 시작한 쪽 카드 제목·본문. {name}: 초대한 사람 이름
export const FRIEND_NOTICES = {
  invite: {
    title: '오늘도 물렸다',
    text: '[개미증권] {name}님이 같이 물리자고 한다. 친구 코드 {code}',
  },
  join: {
    alert: '{name} 님 시작 · 1주 받았어요',
    inviter: { title: '{name}{i} 시작했다', body: '초대장을 받고 첫 출근을 했다. 둘 다 주식 1주를 받았다.' },
    invitee: { title: '{name}의 초대장', body: '첫 출근 선물로 주식 1주가 들어왔다. {name}도 1주를 받았다.' },
  },
};

/** 글 속 {열쇠}를 값으로 바꾼다 */
export function fillNotice(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
