/**
 * 이야기 6 「한정판 추첨」. 대본은 `docs/game-2.0/revamp/stories/6-limited-draw.md`이고 문구는 이 파일에만 둔다.
 *
 * - 35세 8월 운동화, 45세 8월 시계. 응모 → 오후 세 시 발표 → 당첨이면 결제와 받는 날, 낙첨이면 그날 밤 웃돈 매물 → 뒷시세.
 * - 당첨(`draw-35-result`)과 뒷시세(`draw-35-price:up`/`:down`)는 카드가 열릴 때 판 시드로 정하는 숨은 기록이다(`marks`의 `chance`).
 *   표시의 앞말은 카드 단계와 달라야 한다. 같으면 표시가 그 카드에 답한 것으로 읽혀 카드가 닫힌다.
 *   새로고침과 이어하기, 서버 재생에서 같은 값이 나온다.
 * - 되판 돈과 웃돈은 카드 흐름(`kind: 'card'`)으로만 오가고 투자 손익에 섞이지 않는다.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard, StoryVariant } from '../lifeStoryBundle.ts';
import type { StoryCond } from '../../engine/storyConditions.ts';
import type { StoryClip, StoryEnding } from './index.ts';

export const LIMITED_DRAW_STORY = 'limited-draw';

const story = { story: LIMITED_DRAW_STORY } as const;
const at = (age: number, date: string, minute: number, days: number, untilMinute?: number) =>
  ({ ...story, age, start: { date }, minute, days, ...(untilMinute !== undefined && { untilMinute }) }) as const;
const late = 23 * 60;
const afternoon = 15 * 60;
const night = 21 * 60;

/** 한 해의 갈래. 앞말만 바꿔 35세와 45세가 같게 읽는다(6절). */
function paths(prefix: 'draw-35' | 'draw-45') {
  return {
    applied: `${prefix}-entry:apply`,
    win: `${prefix}-result:win`,
    lose: `${prefix}-result:lose`,
    up: `${prefix}-price:up`,
    down: `${prefix}-price:down`,
    resold: `${prefix}-use:resell`,
    wore: `${prefix}-use:wear`,
    boxed: `${prefix}-use:missed`,
    premium: `${prefix}-resale:buy`,
    passed: `${prefix}-buy:pass`,
    lapsed: `${prefix}-buy:missed`,
    closed: { any: [`${prefix}-resale:close`, `${prefix}-resale:missed`] },
    lostSeen: `${prefix}-lost:seen`,
  } as const;
}
const Y35 = paths('draw-35');
const Y45 = paths('draw-45');

/** 35세에 떨어진 것을 화면에서 본 판(4절 Y1). 뒷시세 카드의 「떨어진 구름밟기 0호」는 오른 판에만 나온다. */
const LOST35 = { any: [Y35.lostSeen, Y35.premium, { all: [Y35.lose, Y35.up, 'draw-35-after:seen'] }] } as const;
/** 35세에 당첨을 화면에서 본 판. 답했거나 기한을 넘겨 취소 알림을 받았다. */
const WON35 = 'draw-35-buy:*';

/** 발표 시각에 남기는 당첨. 같은 앞말의 표시는 판마다 한 번 굴린 값 하나로 정하고 위에서부터 처음 맞는 것을 쓴다. */
const result = (y: typeof Y35, rolls: readonly { chance: number; when?: StoryCond }[]) =>
  [...rolls.map(roll => ({ fact: y.win, ...roll })), { fact: y.lose }] as const;
const after = (y: typeof Y35) => [{ fact: y.up, chance: 1 / 2 }, { fact: y.down }] as const;

const text = (when: StoryCond, body: string): StoryVariant => ({ when, text: body });
const both = (y: typeof Y35, when: StoryCond, up: string, down: string): StoryVariant[] =>
  [text({ all: [when, y.up] }, up), text({ all: [when, y.down] }, down)];

export const LIMITED_DRAW_CARDS = {
  // X1
  'draw-35-entry': {
    ...at(35, '08-09', 13 * 60 + 10, 2, late), art: 'limited-queue-summer',
    title: '가게 앞의 긴 줄',
    text: '신발 가게 앞 줄 끝에 ‘품절’이 붙었다. 구름밟기 0호, 259,000원. 그 밑에 작은 글씨가 있다. “남은 수량은 앱 추첨. 응모 무료.”',
    choices: {
      apply: { label: '응모한다', fact: '구름밟기 0호 추첨에 응모했다.' },
      skip: { label: '지나친다', fact: '구름밟기 0호 추첨에 응모하지 않고 지나쳤다.' },
    },
  },
  // X2. 발표 전에는 일정표에 발표 시각만 보인다. 열리는 순간 당첨이 정해지고, 떨어진 판에서는 X3으로 바뀐다.
  'draw-35-buy': {
    ...at(35, '08-12', afternoon, 1, late), art: 'messages',
    when: { all: [Y35.applied], none: [Y35.lose] },
    marks: result(Y35, [{ chance: 1 / 3 }]),
    scheduleTitle: '구름밟기 0호 추첨 발표',
    shortfall: '결제할 돈이 부족해요.',
    title: '오후 세 시의 알림',
    text: '앱 알림이다. “축하합니다. 구름밟기 0호에 당첨되셨어요. 259,000원을 내일 23시까지 결제해 주세요.” 손이 조금 떨린다.',
    nextDay: {
      title: '다시 온 알림',
      text: '앱 알림이 또 왔다. “축하합니다. 구름밟기 0호에 당첨되셨어요. 259,000원을 오늘 23시까지 결제해 주세요.” 손이 조금 떨린다.',
    },
    missed: '구름밟기 0호의 결제 기한을 넘겨 당첨이 취소됐다.',
    choices: {
      buy: { label: '결제한다', fact: '당첨된 구름밟기 0호를 259,000원에 결제했다.', cost: 259_000 },
      pass: { label: '포기한다', fact: '당첨된 구름밟기 0호를 결제하지 않고 포기했다.' },
    },
  },
  // X3
  'draw-35-lost': {
    ...at(35, '08-12', afternoon, 0, late), art: 'messages',
    when: Y35.lose,
    title: '오후 세 시의 알림',
    text: '앱 알림이다. “아쉽지만 이번에는 함께하지 못했어요.” 응모한 사람은 41만 명, 당첨된 사람은 300명이었다고 한다.',
    choices: { seen: { label: '알림을 닫는다', fact: '구름밟기 0호 추첨에서 떨어졌다.' } },
  },
  // X4
  'draw-35-resale': {
    ...at(35, '08-12', night, 1, late), art: 'messages',
    when: Y35.lose,
    shortfall: '살 돈이 부족해요.',
    title: '벌써 올라온 매물',
    text: '중고마당에 구름밟기 0호가 올라왔다. 52만 원. 정가의 두 배다. 판매자 소개에는 “당첨만 열한 번”이라고 적혀 있다.',
    choices: {
      buy: { label: '산다', fact: '추첨에서 떨어진 구름밟기 0호를 52만 원에 웃돈 주고 샀다.', cost: 520_000 },
      close: { label: '창을 닫는다', fact: '웃돈이 붙은 구름밟기 0호 매물을 보고 창을 닫았다.' },
    },
  },
  // X5
  'draw-35-use': {
    ...at(35, '08-19', 19 * 60, 4), art: 'limited-shoe-box',
    when: 'draw-35-buy:buy',
    title: '문 앞의 상자',
    text: '상자가 왔다. 구름밟기 0호. 중고마당에는 같은 신발이 52만 원에 올라와 있다. 비닐을 뜯는 순간 그냥 신발이다.',
    missed: '구름밟기 0호 상자를 뜯지 않고 두었다.',
    choices: {
      wear: { label: '뜯어서 신는다', fact: '구름밟기 0호의 비닐을 뜯고 신었다.' },
      resell: { label: '되판다', fact: '구름밟기 0호를 뜯지 않고 52만 원에 되팔았다.', cost: -520_000 },
    },
  },
  // X6. 기본 문장은 「떨어지고 오름」이다.
  'draw-35-after': {
    ...at(35, '08-30', night, 0, late), art: 'messages',
    when: Y35.applied,
    marks: after(Y35),
    title: '78만 원이 된 신발',
    text: '떨어진 구름밟기 0호가 78만 원이 됐다. 내 것이 아니라서 배가 덜 아프다. 조금 덜.',
    variants: [
      { when: Y35.down, title: '재발매 소식', text: '구름밟기 0호가 재발매된다. 이번에는 선착순이다. 가게 앞 줄은 벌써 건물을 한 바퀴 돌았다.',
        choices: { seen: { fact: '구름밟기 0호가 재발매되어 시세가 21만 원으로 내렸다.' } } },
      ...both(Y35, Y35.resold,
        '되판 구름밟기 0호가 78만 원에 다시 올라왔다. 내가 판 값은 52만 원이다. 익숙한 기분이다.',
        '재발매 소식에 구름밟기 0호 시세가 21만 원이 됐다. 내가 판 뒤에 내리는 일도 있다.'),
      ...both(Y35, Y35.wore,
        '구름밟기 0호 시세가 78만 원이 됐다. 내 것은 벌써 뒤축이 닳았다. 닳은 신발에는 시세가 없다.',
        '재발매 소식에 시세가 21만 원이 됐다. 신발은 발에 맞는다. 시세가 안 맞을 뿐이다.'),
      ...both(Y35, Y35.boxed,
        '구름밟기 0호 시세가 78만 원이 됐다. 내 것은 상자째 신발장에 있다. 뜯기가 더 어려워졌다.',
        '재발매 소식에 시세가 21만 원이 됐다. 내 것은 상자째 신발장에 있다. 팔 때를 또 놓쳤다.'),
      ...both(Y35, Y35.premium,
        '52만 원에 산 구름밟기 0호가 78만 원이 됐다. 내가 산 뒤에 오르는 것도 있다. 주식이 아니라 신발이다.',
        '52만 원에 산 구름밟기 0호가 재발매로 21만 원이 됐다. 신발에도 물렸다.'),
      ...both(Y35, Y35.passed,
        '포기한 구름밟기 0호가 78만 원이 됐다. 당첨을 무른 사람은 삼백 명 가운데 나 하나일 것이다.',
        '포기한 구름밟기 0호가 재발매로 21만 원이 됐다. 안 사길 잘했다고 혼자 세 번 말했다.'),
      ...both(Y35, Y35.lapsed,
        '기한을 넘긴 구름밟기 0호가 78만 원이 됐다. 당첨을 무른 사람은 삼백 명 가운데 나 하나일 것이다.',
        '기한을 넘긴 구름밟기 0호가 재발매로 21만 원이 됐다. 안 사길 잘했다고 혼자 세 번 말했다.'),
    ],
    choices: { seen: { label: '화면을 끈다', fact: '구름밟기 0호의 시세가 78만 원까지 올랐다.' } },
  },

  // Y1. 기본 문장은 「가게 판」(35세에 응모하지 않았거나 그 카드를 놓친 판)이다.
  'draw-45-entry': {
    ...at(45, '08-11', 13 * 60 + 10, 2, late), art: 'limited-queue-summer',
    title: '시계 가게 앞의 줄',
    text: '시계 가게 앞 줄 끝에 ‘품절’이 붙었다. 한결 30주년, 690,000원. 그 밑에 작은 글씨가 있다. “남은 수량은 앱 추첨. 응모 무료.”',
    variants: [
      { when: Y35.applied, title: '십 년 만의 알림', art: 'messages',
        text: '십 년 전 그 추첨 앱의 알림이다. 이번에는 시계다. “한결 30주년, 690,000원. 응모 무료.” 그때 깔아 둔 앱을 아직 지우지 않았다.' },
      text(LOST35, '십 년 전 그 추첨 앱의 알림이다. 이번에는 시계다. “한결 30주년, 690,000원. 응모 무료.” 그때 떨어지고도 앱은 지우지 않았다.'),
      text(WON35, '십 년 전 구름밟기를 뽑아 준 그 앱의 알림이다. 이번에는 시계다. “한결 30주년, 690,000원. 응모 무료.”'),
    ],
    choices: {
      apply: { label: '응모한다', fact: '한결 30주년 시계 추첨에 응모했다.' },
      skip: { label: '지나친다', fact: '한결 30주년 시계 추첨에 응모하지 않고 지나쳤다.' },
    },
  },
  // Y2. 35세에 떨어진 사람이 더 자주 붙는다(1절 당첨 확률).
  'draw-45-buy': {
    ...at(45, '08-14', afternoon, 1, late), art: 'messages',
    when: { all: [Y45.applied], none: [Y45.lose] },
    marks: result(Y45, [
      { chance: 2 / 3, when: Y35.lose },
      { chance: 1 / 4, when: Y35.win },
      { chance: 1 / 3, when: { none: [Y35.lose, Y35.win] } },
    ]),
    scheduleTitle: '한결 30주년 추첨 발표',
    shortfall: '결제할 돈이 부족해요.',
    title: '오후 세 시의 알림',
    text: '앱 알림이다. “축하합니다. 한결 30주년에 당첨되셨어요. 690,000원을 내일 23시까지 결제해 주세요.” 화면을 한 번 더 읽는다.',
    nextDay: {
      title: '다시 온 알림',
      text: '앱 알림이 또 왔다. “축하합니다. 한결 30주년에 당첨되셨어요. 690,000원을 오늘 23시까지 결제해 주세요.” 화면을 한 번 더 읽는다.',
    },
    missed: '한결 30주년의 결제 기한을 넘겨 당첨이 취소됐다.',
    choices: {
      buy: { label: '결제한다', fact: '당첨된 한결 30주년 시계를 690,000원에 결제했다.', cost: 690_000 },
      pass: { label: '포기한다', fact: '당첨된 한결 30주년 시계를 결제하지 않고 포기했다.' },
    },
  },
  // Y3
  'draw-45-lost': {
    ...at(45, '08-14', afternoon, 0, late), art: 'messages',
    when: Y45.lose,
    title: '오후 세 시의 알림',
    text: '앱 알림이다. “아쉽지만 이번에는 함께하지 못했어요.” 응모한 사람은 63만 명, 당첨된 사람은 300명이었다고 한다.',
    variants: [text(Y35.lostSeen, '앱 알림이다. “아쉽지만 이번에는 함께하지 못했어요.” 십 년 전과 토씨 하나 다르지 않다.')],
    choices: { seen: { label: '알림을 닫는다', fact: '한결 30주년 시계 추첨에서 떨어졌다.' } },
  },
  // Y4
  'draw-45-resale': {
    ...at(45, '08-14', night, 1, late), art: 'messages',
    when: Y45.lose,
    shortfall: '살 돈이 부족해요.',
    title: '벌써 올라온 매물',
    text: '중고마당에 한결 30주년이 올라왔다. 135만 원. 정가의 두 배에서 조금 빠진다. 사진 속 시계는 비닐도 떼지 않았다.',
    choices: {
      buy: { label: '산다', fact: '추첨에서 떨어진 한결 30주년을 135만 원에 웃돈 주고 샀다.', cost: 1_350_000 },
      close: { label: '창을 닫는다', fact: '웃돈이 붙은 한결 30주년 매물을 보고 창을 닫았다.' },
    },
  },
  // Y5
  'draw-45-use': {
    ...at(45, '08-21', 19 * 60, 4), art: 'limited-watch-box',
    when: 'draw-45-buy:buy',
    title: '문 앞의 작은 상자',
    text: '상자가 왔다. 한결 30주년. 중고마당에는 같은 시계가 135만 원에 올라와 있다. 보호 비닐 한 장이 66만 원인 셈이다.',
    missed: '한결 30주년 상자를 열지 않고 두었다.',
    choices: {
      wear: { label: '손목에 찬다', fact: '한결 30주년의 비닐을 떼고 손목에 찼다.' },
      resell: { label: '되판다', fact: '한결 30주년을 비닐도 떼지 않고 135만 원에 되팔았다.', cost: -1_350_000 },
    },
  },
  // Y6. 기본 문장은 「떨어지고 오름」이다. 「되팔고」의 마지막 문장은 35세에 본 것에 따라 바꾼다.
  'draw-45-after': {
    ...at(45, '09-01', night, 0, late), art: 'messages',
    when: Y45.applied,
    marks: after(Y45),
    title: '190만 원이 된 시계',
    text: '떨어진 한결 30주년이 190만 원이 됐다. 내 것이 아니라서 배가 덜 아프다. 조금 덜.',
    variants: [
      { when: Y45.down, title: '31주년 판 소식', text: '한결이 31주년 판을 낸다고 한다. 이번에도 앱 추첨이다. 응모 무료라는 글씨가 여전히 작다.',
        choices: { seen: { fact: '한결이 31주년 판을 예고해 30주년 시세가 55만 원으로 내렸다.' } } },
      ...both(Y45, Y45.resold,
        '되판 한결 30주년이 190만 원에 다시 올라왔다. 내가 판 값은 135만 원이다. 판 뒤에 오르는 건 주식만이 아니다.',
        '한결이 31주년 판을 낸다고 한다. 30주년 시세는 55만 원이 됐다. 내가 판 뒤에 내리는 일도 있다.'),
      ...both(Y45, { all: [Y45.resold, Y35.resold, Y35.up, 'draw-35-after:seen'] },
        '되판 한결 30주년이 190만 원에 다시 올라왔다. 내가 판 값은 135만 원이다. 십 년 전에도 이랬다.',
        '한결이 31주년 판을 낸다고 한다. 30주년 시세는 55만 원이 됐다. 이번에는 내가 판 뒤에 내렸다.'),
      ...both(Y45, { all: [Y45.resold, Y35.resold, Y35.down, 'draw-35-after:seen'] },
        '되판 한결 30주년이 190만 원에 다시 올라왔다. 내가 판 값은 135만 원이다. 이번에는 내가 판 뒤에 올랐다.',
        '한결이 31주년 판을 낸다고 한다. 30주년 시세는 55만 원이 됐다. 이번에도 내가 판 뒤에 내렸다.'),
      ...both(Y45, Y45.wore,
        '한결 30주년 시세가 190만 원이 됐다. 손목이 갑자기 무겁다. 문고리에 벌써 한 번 긁혔다.',
        '한결이 31주년 판을 낸다고 한다. 30주년 시세는 55만 원이 됐다. 시계는 일 초도 틀리지 않는다.'),
      ...both(Y45, Y45.boxed,
        '한결 30주년 시세가 190만 원이 됐다. 내 것은 상자째 서랍에 있다. 뜯기가 더 어려워졌다.',
        '31주년 판 소식에 시세가 55만 원이 됐다. 내 것은 상자째 서랍에 있다. 팔 때를 또 놓쳤다.'),
      ...both(Y45, Y45.premium,
        '135만 원에 산 한결 30주년이 190만 원이 됐다. 내가 산 뒤에 오르는 것도 있다. 주식이 아니라 시계다.',
        '135만 원에 산 한결 30주년이 55만 원이 됐다. 31주년 판이 나온단다. 시간은 잘 맞는다.'),
      ...both(Y45, Y45.passed,
        '포기한 한결 30주년이 190만 원이 됐다. 69만 원을 아낀 값으로 121만 원을 놓쳤다.',
        '포기한 한결 30주년이 55만 원이 됐다. 31주년 판이 나온단다. 안 사길 잘했다고 혼자 세 번 말했다.'),
      ...both(Y45, Y45.lapsed,
        '기한을 넘긴 한결 30주년이 190만 원이 됐다. 결제 버튼 한 번에 121만 원이 걸려 있었다.',
        '기한을 넘긴 한결 30주년이 55만 원이 됐다. 31주년 판이 나온단다. 안 사길 잘했다고 혼자 세 번 말했다.'),
    ],
    choices: { seen: { label: '화면을 끈다', fact: '한결 30주년의 시세가 190만 원까지 올랐다.' } },
  },
} as const satisfies Record<string, BundleCard>;

/**
 * 7절 나이 전환 컷(영역 hobby, 그림 alley). 같은 영역의 사진 모임 컷(27)이 있으면 그쪽이 쓰인다.
 * 놓친 확인 카드에 기대지 않도록 컷이 기대는 기록을 조건에 둔다. 위에서부터 처음 맞는 하나를 쓴다.
 */
const clip = (age: 35 | 45, id: string, priority: number, when: StoryCond, text: string): StoryClip => ({
  id: `limited-draw-${age}-${id}`, age, story: LIMITED_DRAW_STORY, area: 'hobby', priority, when, art: 'alley', text,
});
export const LIMITED_DRAW_CLIPS: readonly StoryClip[] = [
  clip(35, 'resell', 18, Y35.resold, '당첨된 구름밟기 0호를 뜯지도 않고 52만 원에 팔았다.'),
  clip(35, 'wear', 18, Y35.wore, '당첨된 구름밟기 0호를 신고 다녔다. 밑창이 먼저 닳았다.'),
  clip(35, 'boxed', 18, Y35.boxed, '당첨된 구름밟기 0호를 상자째 신발장에 넣어 두었다.'),
  clip(35, 'premium', 18, Y35.premium, '추첨에서 떨어진 구름밟기 0호를 웃돈 주고 샀다.'),
  clip(35, 'pass', 14, Y35.passed, '당첨된 구름밟기 0호를 사지 않았다. 259,000원이 아까웠다.'),
  clip(35, 'lapsed', 14, Y35.lapsed, '당첨된 구름밟기 0호의 결제 기한을 넘겼다. 당첨은 취소됐다.'),
  clip(35, 'lost', 12, { all: [Y35.closed, Y35.lostSeen] }, '구름밟기 0호 추첨에서 떨어졌다. 응모는 무료였다.'),
  clip(35, 'unseen', 12, Y35.closed, '구름밟기 0호 추첨에 응모했다. 당첨 알림은 오지 않았다.'),
  clip(45, 'resell', 18, Y45.resold, '당첨된 한결 30주년을 차 보지도 않고 135만 원에 팔았다.'),
  clip(45, 'wear', 18, Y45.wore, '당첨된 한결 30주년을 손목에 찼다. 문고리에 한 번 긁혔다.'),
  clip(45, 'boxed', 18, Y45.boxed, '당첨된 한결 30주년을 상자째 서랍에 넣어 두었다.'),
  clip(45, 'premium', 18, Y45.premium, '추첨에서 떨어진 한결 30주년을 웃돈 주고 샀다.'),
  clip(45, 'pass', 14, Y45.passed, '당첨된 한결 30주년을 사지 않았다. 690,000원이 아까웠다.'),
  clip(45, 'lapsed', 14, Y45.lapsed, '당첨된 한결 30주년의 결제 기한을 넘겼다. 당첨은 취소됐다.'),
  clip(45, 'lost-again', 12, { all: [Y45.closed, Y45.lostSeen, Y35.applied] }, '한결 30주년 추첨에서 떨어졌다. 십 년 뒤에도 응모는 무료였다.'),
  clip(45, 'lost', 12, { all: [Y45.closed, Y45.lostSeen] }, '한결 30주년 추첨에서 떨어졌다. 응모는 무료였다.'),
  clip(45, 'unseen', 12, Y45.closed, '한결 30주년 추첨에 응모했다. 당첨 알림은 오지 않았다.'),
];

/** 7절 엔딩 문장(0편 9절의 여덟째 자리, 55세 인계 뒤). 가진 판에만 쓰고, 둘 다 가졌으면 시계가 먼저다. */
const ending = (when: StoryCond, body: string): StoryEnding => ({ story: LIMITED_DRAW_STORY, slot: 'afterCareer', when, text: body });
export const LIMITED_DRAW_ENDINGS: readonly StoryEnding[] = [
  ending({ any: [Y45.wore, Y45.premium] }, '한결 30주년은 아직 손목에 있다. 시세는 그 뒤로 찾아보지 않았다.'),
  ending(Y45.boxed, '한결 30주년은 지금도 상자째 서랍에 있다. 한 번도 차지 않았다.'),
  ending({ any: [Y35.wore, Y35.premium] }, '구름밟기 0호는 밑창이 닳은 채 신발장 맨 위 칸에 있다.'),
  ending(Y35.boxed, '구름밟기 0호는 지금도 상자째 신발장에 있다. 한 번도 신지 않았다.'),
];
