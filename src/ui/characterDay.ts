import { STRONG_MOOD_PNL, type CharacterMood } from '../data/characterAppearance.ts';
import { DAILY_LINES } from '../data/dailyLines.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { TIME } from '../data/time.ts';
import { isEmployed } from '../engine/employment.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import type { GameTime } from '../engine/clock.ts';
import { cardText, dailyRecord, lifeFollowUp, type Account, type GameWorld } from '../engine/player.ts';
import { STOCK_BY_ID, todayPnl } from './market.ts';

const INVESTMENT_LINE_THRESHOLD = 5_000;

/** 희망퇴직 위로금·상여가 들어온 날의 한 줄. 결산이 같은 묶음을 골랐으면 그 문장, 결산 전이면 묶음의 첫 문장 */
function storyMoneyLine(rule: string, record: ReturnType<typeof dailyRecord>): string {
  return record?.lineRule === rule ? record.line : DAILY_LINES.find(item => item.id === rule)!.lines[0]!;
}

export function characterAge(date: string): number {
  const start = FIRST_CHAPTER.entryDate;
  const years = Number(date.slice(0, 4)) - Number(start.slice(0, 4));
  const anniversaryAhead = date.slice(5) < start.slice(5);
  return FIRST_CHAPTER.age + Math.max(0, years - Number(anniversaryAhead));
}

export function characterDay(account: Account, world: GameWorld, t: GameTime) {
  const record = dailyRecord(account, t.day);
  const entries = account.ledger.filter(e => e.day === t.day && e.minute <= t.minute);
  const interest = entries.reduce((total, e) => total + (e.kind === 'interest' ? e.debt ?? 0 : 0), 0);
  const stockPnl = todayPnl(account, t, world).pnl + (record ? record.credit?.interest ?? 0 : interest);
  let mood: CharacterMood = 'calm';
  if (stockPnl >= STRONG_MOOD_PNL) mood = 'very-happy';
  else if (stockPnl <= -STRONG_MOOD_PNL) mood = 'very-sad';
  else if (stockPnl > 0) mood = 'happy';
  else if (stockPnl < 0) mood = 'sad';

  const choice = account.cards.slice().reverse().find(c => !c.pending && !c.missed &&
    (c.chosenDay ?? c.day) === t.day && (c.chosenDay !== undefined || c.minute <= t.minute));
  const newStory = isNewStoryMarket(world.calendar);
  const card = choice && lifeCardById(choice.card, newStory);
  const lifeLine = choice && card
    ? (choice.choice === undefined ? cardText(choice, id => STOCK_BY_ID.get(id)?.name ?? id, newStory).text : card.choices?.[choice.choice]?.after)
    : undefined;

  const followUp = record?.lifeFollowUp ?? lifeFollowUp(account, t.day);

  const employed = isEmployed(account);
  let line: string;
  if (entries.some(e => e.forced)) {
    line = record?.flags.includes('marginCall') ? record.line : employed ? '내 주식이 나보다 먼저 출근했다. 증권사가 팔았다.' : '증권사가 내 주식을 팔았다.';
  } else if (stockPnl >= INVESTMENT_LINE_THRESHOLD) {
    line = stockPnl < 15_000 ? '점심값만큼 벌었다. 오늘 커피는 괜히 더 맛있었다.' : '계좌가 빨갛다. 오늘은 숫자를 한 번 더 보고 싶다.';
  } else if (stockPnl <= -INVESTMENT_LINE_THRESHOLD) {
    line = t.minute >= TIME.regularClose ? '계좌를 열었다가 바로 닫았다. 오늘은 그 숫자면 충분하다.' : '잠깐 사이 주식이 내렸다. 차트를 내려놓고 물을 한 잔 마셨다.';
  } else if (entries.some(e => e.kind === 'severance')) {
    line = storyMoneyLine('retire-offer-severance', record);
  } else if (entries.some(e => e.kind === 'bonus')) {
    line = storyMoneyLine('retire-offer-bonus', record);
  } else if (lifeLine) {
    line = lifeLine;
  } else if (followUp) {
    line = followUp;
  } else if (entries.some(e => e.kind === 'salary')) {
    line = '월급이 들어왔다. 오늘은 잔액을 보는 게 반가웠다.';
  } else if (entries.some(e => e.kind === 'rent')) {
    line = '월세를 냈다. 이번 달에도 내가 지킬 자리가 생겼다.';
  } else if (entries.some(e => e.kind === 'buy' || e.kind === 'sell')) {
    line = record?.line ?? '주문을 한 번 넣었다. 계좌의 숫자는 아직 조용하다.';
  } else {
    line = record && employed ? '출근하고, 일하고, 집에 왔다. 오늘은 그걸로 충분했다.'
      : record?.line ?? '오늘은 아직 별일 없다.';
  }
  return { mood, line } as const;
}
