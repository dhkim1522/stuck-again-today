/**
 * 이야기 4 「수익 인증방」. 대본은 `docs/game-2.0/revamp/stories/4-proof-room.md`이고 문구는 이 파일에만 둔다.
 *
 * - 29세 05-18 점심 뒤 동료의 초대 → 들어간 판은 방 구경(그날 밤) → 방장의 공지(05-19 08:10) → 이틀 뒤(05-20 저녁)
 *   → 남은 판은 연휴 앞의 금요일(05-22 14:10)과 방장이 움직인 날(05-26 10:45).
 * - 초대에 답한 판은 다음 날의 동료(05-27 점심), 사기인 방에 남은 판은 쪽지(05-28 저녁), 들어간 판은 한 달 뒤(06-15 08:30).
 * - 방의 정체와 종목은 판 시드로 정한 시장 사건(`src/data/lifeV3/proofRoom.ts`)을 그대로 읽는다.
 *   조건 판정에 쓰는 `@proof-room*`, `@first-job`은 `src/engine/proofRoomStory.ts`가 만든다.
 * - 본문의 `{종목}`과 조사(`{이/가}`, `{을/를}`)는 화면이 채운다(`src/ui/proofRoomText.ts`). 서버는 문장을 읽지 않는다.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard, StoryVariant } from '../lifeStoryBundle.ts';
import type { StoryClip } from './index.ts';

export const PROOF_ROOM_STORY = 'proof-room';

/** 판 시드로 정한 방의 정체. 초대 카드가 열릴 때 기록으로 남긴다(1절). */
export const PROOF_ROOM_SCAM = 'proof-room-kind:scam';
export const PROOF_ROOM_PLAIN = 'proof-room-kind:plain';
/** 05-26 10:45(P5)부터 그날 장 마감까지 뽑힌 종목을 산 판. 쪽지(P7)가 열릴 때 기록으로 남긴다(6절). */
export const PROOF_ROOM_DIP_CONTEXT = '@proof-room-dip:bought';
const DIP_BOUGHT = 'proof-room-dip:bought';
/** 사흘(이야기 2)이 진행 중인 판. 사흘이 들어오면 그 엔진이 이 문맥 기록을 만든다(0편 5절). */
export const THREE_DAYS_ACTIVE = '@three-days:active';
/**
 * 초대 카드가 뜬(뜨는) 판의 05-18~05-29(점심 내기를 쉬는 때)에 뽑지 않는 생활 카드. 동료가 「나만 알아」 하며 종목을 찍어 주는
 * 카드라 초대 카드와 소재가 겹친다.
 */
export const PROOF_ROOM_QUIET_CARDS: readonly string[] = ['tip'];

const SCAM = PROOF_ROOM_SCAM;
const PLAIN = PROOF_ROOM_PLAIN;
const JOINED = 'proof-room-invite:join';
const DECLINED = 'proof-room-invite:decline';
/** 방에 남은 판. 이틀 뒤 카드를 놓친 판도 남은 것으로 읽는다(5절). */
const STAYED = { any: ['proof-room-stay:stay', 'proof-room-stay:missed'] } as const;
const REPORTED = 'proof-room-stay:report';
const SENT = 'proof-room-victims:send';
const EXIT_SEEN = 'proof-room-exit:seen';
const COWORKER_SEEN = 'proof-room-coworker:seen';
const NEWS_SEEN = 'proof-room-news:seen';

const story = { story: PROOF_ROOM_STORY } as const;
const at = (date: string, minute: number, days: number, untilMinute: number) =>
  ({ ...story, age: 29, start: { date }, minute, days, untilMinute }) as const;
const hm = (hour: number, minute = 0) => hour * 60 + minute;
const late = hm(23);
/** 확인만 하는 카드의 버튼 */
const seen = (label: string, fact: string) => ({ seen: { label, fact } });
const variant = (when: StoryVariant['when'], title: string | undefined, text: string, fact: string): StoryVariant =>
  ({ when, ...(title !== undefined && { title }), text, choices: { seen: { fact } } });

export const PROOF_ROOM_CARDS = {
  // P1
  'proof-room-invite': {
    ...at('05-18', hm(12, 20), 0, late), art: 'messages',
    when: { all: ['@proof-room:*', '@first-job'], none: [THREE_DAYS_ACTIVE] },
    title: '동료가 보여 준 방',
    text: '점심을 먹고 나오는데 동료가 휴대폰을 내민다. “수익 인증방인데 내 초대로만 들어와. 방장이 찍는 게 진짜야. 나만 알아.”',
    missed: '동료가 보여 주려던 방을 보지 못했다.',
    marks: [
      { fact: SCAM, when: '@proof-room:scam' },
      { fact: PLAIN, when: '@proof-room:plain' },
      ...(['gabot-ind', 'gabang-nara', 'geongangjeup-nara', 'battery-recycle'] as const)
        .map(stock => ({ fact: `proof-room-stock:${stock}`, when: `@proof-room-stock:${stock}` })),
    ],
    choices: {
      join: { label: '들어가 본다', fact: '동료의 초대로 인증방에 들어갔다.' },
      decline: { label: '됐다고 한다', fact: '동료가 보여 준 인증방에 들어가지 않았다.' },
    },
  },
  // P2
  'proof-room-look': {
    ...at('05-18', hm(20, 30), 0, late), art: 'proof-room-feed',
    when: JOINED,
    title: '새벽종 인증 1관',
    text: '방에는 1,482명이 있다. 수익 인증 사진이 줄줄이 올라온다. 사진 속 날짜는 석 달 전이고 계좌 끝자리는 사진마다 다르다.',
    variants: [
      { when: PLAIN, art: 'messages', text: '방에는 1,482명이 있다. 방장이 오늘 날짜의 계좌 사진을 올렸다. 한 종목은 파랗다. “저도 틀립니다. 비중은 각자 정하세요.”' },
    ],
    choices: seen('방을 닫는다', '인증방에 올라온 수익 인증 사진들을 봤다.'),
  },
  // P3
  'proof-room-notice': {
    ...at('05-19', hm(8, 10), 0, hm(9)), art: 'messages',
    when: JOINED,
    title: '여덟 시 십 분의 공지',
    text: '방장 새벽종의 공지다. “오늘 종목은 {종목}. 9시 정각. 늦으면 못 탑니다. 의심하는 분은 강퇴합니다.”',
    variants: [
      { when: PLAIN, text: '방장 새벽종의 공지다. “오늘 보는 종목은 {종목}. 납품 공시가 나올 것 같습니다. 틀릴 수 있어요. 각자 판단.”' },
    ],
    choices: seen('공지를 닫는다', '방장이 {종목}{을/를} 찍었다.'),
  },
  // P4
  'proof-room-stay': {
    ...at('05-20', hm(19), 1, late), art: 'messages',
    when: JOINED,
    title: '이틀째 오른 종목',
    text: '방장이 찍은 {종목}{이/가} 이틀째 올랐다. 인증 사진이 쏟아진다. 근거를 물은 사람은 강퇴당했다. 동료는 더 샀다고 한다.',
    // 05-21은 장 전에는 이틀째, 장중에는 사흘째라 「그제부터」로 쓴다.
    nextDay: {
      title: '그제부터 오른 종목',
      text: '방장이 찍은 {종목}{이/가} 그제부터 계속 오른다. 인증 사진이 쏟아진다. 근거를 물은 사람은 강퇴당했다. 동료는 더 샀다고 한다.',
    },
    variants: [
      {
        when: PLAIN, text: '방장이 찍은 {종목}{이/가} 이틀째 올랐다. 방장은 더 안 산다고 했다. 근거를 묻자 공시 링크가 달렸다. 동료는 더 샀다고 한다.',
        nextDay: { text: '방장이 찍은 {종목}{이/가} 그제부터 계속 오른다. 방장은 더 안 산다고 했다. 근거를 묻자 공시 링크가 달렸다. 동료는 더 샀다고 한다.' },
      },
    ],
    choices: {
      stay: { label: '방에 남는다', fact: '인증방에 남았다.' },
      report: { label: '신고하고 나간다', fact: '인증방을 금융살핌원에 신고하고 나왔다.' },
    },
  },
  // P4b
  'proof-room-friday': {
    ...at('05-22', hm(14, 10), 0, late), art: 'messages',
    when: STAYED,
    title: '연휴 앞의 금요일',
    text: '방장 새벽종의 글이다. “월요일은 장이 쉽니다. 화요일 9시에 한 번 더 갑니다. 월급 들어온 분들, 오늘 장 끝나기 전에 채우세요.”',
    variants: [
      variant(PLAIN, undefined, '방장 새벽종의 글이다. “월요일은 장이 쉽니다. 공시가 언제 나올지는 저도 모릅니다. 저는 조금 줄였어요. 각자 판단.”',
        '방장이 연휴 전에 조금 줄였다고 했다.'),
    ],
    choices: seen('방을 닫는다', '방장이 연휴가 끝나면 한 번 더 간다고 했다.'),
  },
  // P5. 이 카드가 열리는 순간(05-26 10:45)의 보유를 남긴다. 값은 `proofRoomContext`가 장부로 되짚는다.
  // 대본은 10:40이지만 사기 판 시세는 10:44까지 +8% 안팎이고 10:45에 +3%로 떨어진다(`lifeV3/proofRoom.ts`의 점은 10:44 +3%,
  // 화면 값은 한 분 늦게 닿는다). 「꺾였다」가 화면과 맞게 10:45에 연다.
  'proof-room-exit': {
    ...at('05-26', hm(10, 45), 0, late), art: 'proof-room-silent',
    when: STAYED,
    title: '새벽종 님이 나갔습니다',
    text: '{종목}{이/가} 8% 오르다 꺾였다. 방장이 방을 나갔다. 방에는 1,481명이 남았다. ‘점심은국밥’ 혼자 글을 올렸다. “방장님?”',
    // 조용해진 방(I2)은 사기 방 판만 쓴다. 평범한 방은 인증 사진이 계속 올라오므로 휴대폰 그림이다
    variants: [
      { ...variant(PLAIN, '방장의 글', '방장 새벽종의 글이다. “{종목} 공시 나왔습니다. 저는 절반 팔았어요. 남은 건 각자 판단.” 방에는 인증 사진이 올라온다.',
        '방장이 찍은 {종목}에 납품 공시가 나왔다.'), art: 'messages' },
    ],
    marks: (['yes', 'sold', 'never'] as const)
      .map(held => ({ fact: `proof-room-held:${held}`, when: `@proof-room-held:${held}` })),
    choices: seen('시세를 본다', '인증방의 방장이 말없이 방을 나갔다.'),
  },
  // P6. 동료가 나오는 카드라 첫 직장에 다니는 동안만 뜬다(5절 「초대 뒤 퇴사·이직」).
  'proof-room-coworker': {
    ...at('05-27', hm(12, 20), 0, late), art: 'messages',
    when: { all: [{ any: [JOINED, DECLINED] }, '@first-job'] },
    title: '점심을 거른 동료',
    text: '동료가 점심을 걸렀다. 자리에 가 보니 휴대폰을 엎어 놓고 있다. “방장이 나갔어. 나는 어제 아침에 더 샀는데.”',
    variants: [
      variant({ all: [SCAM, REPORTED] }, '식판을 든 동료',
        '동료가 식판을 들고 와 앉는다. “네가 나간 그 방, 방장이 튀었어. 나는 아직 들고 있어. 너는 어떻게 알았냐.”',
        '동료는 방장이 사라졌고 자기는 아직 들고 있다고 했다.'),
      variant({ all: [SCAM, DECLINED] }, '말이 없는 동료',
        '동료는 점심 내내 말이 없다. 식판을 들고 일어서며 한마디 한다. “그 방 얘기는 하지 마…”',
        '동료는 그 방 얘기를 하지 말라고 했다.'),
      variant({ all: [PLAIN, STAYED] }, '커피를 든 동료',
        '동료가 커피를 들고 온다. “봤지? 내가 진짜라고 했잖아. 이번엔 진짜 진짜였어.”',
        '동료가 이번에는 진짜였다고 말했다.'),
      variant({ all: [PLAIN, REPORTED] }, '휴대폰을 내민 동료',
        '동료가 휴대폰을 내민다. “네가 나가고 방에 신고가 들어왔대. 초대한 나까지 강퇴당했잖아.”',
        '동료가 나 때문에 방에서 강퇴당했다고 말했다.'),
      variant({ all: [PLAIN, DECLINED] }, '커피를 든 동료',
        '동료가 커피를 들고 온다. “그 방 종목 올랐어. 내가 진짜라고 했잖아. 너는 맨날 흘려듣더라.”',
        '동료가 그 방 종목이 올랐다고 알려 왔다.'),
    ],
    choices: seen('밥을 먹는다', '동료는 방장이 나간 날 아침에 더 샀다고 했다.'),
  },
  // P7. 놓치면 답하지 않은 판과 같다. 사기·남음 판에 늘 열리는 05-26 장 마감 뒤 첫 카드라 그날 P5 뒤의 매수를 여기서 남긴다.
  'proof-room-victims': {
    ...at('05-28', hm(19), 4, late), art: 'messages',
    when: { all: [SCAM, STAYED] },
    marks: [{ fact: DIP_BOUGHT, when: PROOF_ROOM_DIP_CONTEXT }],
    title: '‘점심은국밥’의 쪽지',
    text: '방에 남아 있던 ‘점심은국밥’의 쪽지다. “피해 본 사람끼리 모아서 신고하려고요. 방장이 올린 공지 캡처 있으세요?”',
    choices: {
      send: { label: '캡처를 보낸다', fact: '방장의 공지 캡처를 신고하려는 사람에게 보냈다.' },
      ignore: { label: '답하지 않는다', fact: '신고하려는 사람의 쪽지에 답하지 않았다.' },
    },
  },
  // P8. 사기인 판은 08:10 공개 기사(일당 검거) 뒤에 뜬다. 안 들어간 판에는 없다.
  'proof-room-news': {
    ...at('06-15', hm(8, 30), 0, late), art: 'messages',
    when: JOINED,
    title: '‘점심은국밥’의 소식',
    text: '‘점심은국밥’의 쪽지다. “보내 주신 캡처가 증거로 들어갔대요. 방장 잡혔어요. 오늘 점심은 국밥 드세요.”',
    variants: [
      variant({ all: [SCAM, REPORTED] }, '금융살핌원의 문자',
        '금융살핌원의 문자다. “신고하신 내용이 수사에 참고되었습니다.” 아침 기사에는 그 방의 일당이 붙잡혔다고 나온다.',
        '내가 신고한 인증방의 방장이 붙잡혔다.'),
      variant({ all: [SCAM, STAYED], none: [SENT] }, '아침 기사',
        '아침 기사에 {종목}{을/를} 띄운 인증방 일당이 붙잡혔다고 나온다. 방은 아홉 개였다. 내가 있던 방은 새벽종 인증 1관이다.',
        '내가 있던 인증방의 일당이 붙잡혔다는 기사를 봤다.'),
      variant({ all: [PLAIN, REPORTED] }, '금융살핌원의 문자',
        '금융살핌원의 문자다. “신고하신 내용에서 위법 사항을 확인하지 못했습니다.” 동료는 그 방에 못 들어간다.',
        '신고한 인증방에는 위법이 없다는 답을 받았다.'),
      variant({ all: [PLAIN, STAYED] }, '방장의 사과',
        '방장 새벽종이 손실 난 계좌 사진을 올렸다. “지난주 종목은 틀렸습니다. 죄송합니다.” 방에서 나가는 사람은 없었다.',
        '방장이 틀린 날에도 계좌 사진을 올렸다.'),
    ],
    choices: seen('화면을 끈다', '내가 보낸 캡처가 방장을 잡는 증거로 쓰였다.'),
  },
} as const satisfies Record<string, BundleCard>;

/**
 * 6절 29세 → 35세 전환 컷(영역 work, 우선순위 22). 위에서부터 처음 맞는 하나를 쓴다.
 * 놓쳐서 보지 못한 장면을 말하지 않도록 컷이 기대는 기록을 조건에 둔다(6절 둘째 표).
 * 그림은 대본의 `message` 대신 `desk`다. `message`에는 손과 소매가, `coworker`에는 4월 벚꽃이 보인다.
 */
const clip = (id: string, when: StoryClip['when'], text: string): StoryClip => ({
  id: `proof-room-29-${id}`, age: 29, story: PROOF_ROOM_STORY, area: 'work', priority: 22, when, art: 'proofRoomMay', text,
});
const SCAM_STAYED = (...more: string[]) => ({ all: [SCAM, STAYED, ...more] });
export const PROOF_ROOM_CLIPS: readonly StoryClip[] = [
  clip('held', SCAM_STAYED('proof-room-held:yes', EXIT_SEEN), '인증방 방장이 나간 날 {종목}{을/를} 들고 있었다. 방에는 1,481명이 남았다.'),
  clip('held-vanished', SCAM_STAYED('proof-room-held:yes'), '인증방 방장이 사라진 날 {종목}{을/를} 들고 있었다.'),
  clip('sold', SCAM_STAYED('proof-room-held:sold'), '인증방 방장이 나가기 전에 {종목}{을/를} 팔았다. 운이었는지는 모른다.'),
  // 그 순간에는 들고 있지 않았고 방장이 나간 뒤 그날 산 판. 앞의 `sold`(10:45 전에 사고판 판)가 먼저다. P5를 본 판과 놓친 판 모두 쓴다.
  clip('dip', SCAM_STAYED('proof-room-held:never', DIP_BOUGHT), '방장이 사라진 날 {종목}{을/를} 샀다. 싸 보였다.'),
  clip('watched', SCAM_STAYED('proof-room-held:never', EXIT_SEEN), '인증방에서 구경만 했다. 방장이 나가는 것도 구경했다.'),
  clip('watched-vanished', SCAM_STAYED('proof-room-held:never'), '인증방에서 구경만 했다. 방장은 연휴가 끝난 날 사라졌다.'),
  clip('reported', { all: [SCAM, REPORTED] }, '인증방을 신고하고 나왔다. 방장은 다음 달에 붙잡혔다.'),
  clip('declined', { all: [SCAM, DECLINED, COWORKER_SEEN] }, '동료가 보여 준 인증방에 들어가지 않았다. 동료는 한동안 말이 없었다.'),
  clip('plain-reported', { all: [PLAIN, REPORTED, COWORKER_SEEN, NEWS_SEEN] }, '인증방을 신고하고 나왔다. 위법은 없었고 동료만 강퇴당했다.'),
  clip('plain-reported-coworker', { all: [PLAIN, REPORTED, COWORKER_SEEN] }, '인증방을 신고하고 나왔다. 동료는 그 방에서 강퇴당했다.'),
  clip('plain-reported-news', { all: [PLAIN, REPORTED, NEWS_SEEN] }, '인증방을 신고하고 나왔다. 위법은 없다는 답이 왔다.'),
  clip('plain-apology', { all: [PLAIN, STAYED, NEWS_SEEN] }, '인증방 방장은 틀린 날에도 계좌 사진을 올렸다.'),
  clip('plain-stayed', { all: [PLAIN, STAYED] }, '인증방에 남았다. 방장이 찍은 {종목}에는 납품 공시가 나왔다.'),
];
