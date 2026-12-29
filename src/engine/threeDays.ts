/**
 * 이야기 2 「다시 일어서는 사흘」(대본 `docs/game-2.0/revamp/stories/2-three-days.md`, 카드 `src/data/stories/threeDays.ts`).
 *
 * 사흘은 계좌만으로 정한다. 그 나이에 난 생애 첫 파산(재기 사건 `bankrupt`)의 다음 거래일이 첫날(d)이고,
 * d부터 d+3까지가 「사흘이 진행 중」이다(첫날 카드와 사흘 치 카드, 새벽 일의 마지막 봉투까지).
 * 첫 카드를 놓치거나 평소대로 지낸 판도 같은 기간을 쓴다. 점심 내기·응모·통장·돌아온 사람이
 * 기록 없이 같은 날짜를 고르도록, 판정에 생활 기록을 쓰지 않는다.
 *
 * 이 파일은 묶음 카드(`lifeStoryBundle.ts`), sync, 점심 내기가 함께 읽으므로 그 셋을 import하지 않는다.
 */
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { THREE_DAYS_CARDS } from '../data/stories/threeDays.ts';
import { wardrobeOutfitItem, wardrobeResaleValue, wardrobeSeason, type WardrobeOutfitItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import type { Account } from './account/state.ts';
import type { Calendar } from './calendar.ts';
import { employmentStoryWorkplace, isEmployed } from './employment.ts';
import { isNewStoryMarket } from './storyConditions.ts';

export const THREE_DAYS_AGES = [29, 35, 45, 55] as const;
/** 사흘이 진행 중인 거래일 수(첫날 포함) */
export const THREE_DAYS_SPAN = 4;
/** 장 마지막 거래일까지 이만큼 남지 않으면 열지 않는다(첫날 포함) */
const MIN_DAYS_LEFT = 6;
/** 새벽 일당. 첫 카드에서 고른 다음 거래일부터 사흘, 아침 7시 생활비와 함께 들어온다 */
export const THREE_DAYS_DAWN_PAY = 70_000;
export const THREE_DAYS_DAWN_CARD = 'three-days-dawn';
export const THREE_DAYS_DAWN_NOTE = '새벽 물류 센터 일당';
/** 옷 길에서 판 것과 되산 것을 남기는 가계부의 카드 이름(`kind: 'card'`, `wardrobeItem`) */
export const THREE_DAYS_OUTFIT_CARD = 'three-days-outfit';
/** 신용 때문에 파산한 판을 가리는 기간: 유예가 시작된 날의 이만큼 앞 거래일부터 */
const CREDIT_LOOKBACK = 20;

type ThreeDaysAccount = Pick<Account, 'startDay'> &
  Partial<Pick<Account, 'recovery' | 'lifeEventAge' | 'lifeEventDays' | 'ledger' | 'employment' | 'retired' | 'outfitSale'>> & {
    /** 옷 상점에서 산 것 중 지금 가진 것(산 순서). 장 진행 기록에 있고 계좌에는 없어서 부르는 쪽이 붙인다 */
    ownedWardrobe?: readonly WardrobeShopItemId[];
  };

function firstBankrupt(a: ThreeDaysAccount) {
  const events = a.recovery?.events ?? [];
  const index = events.findIndex(event => event.kind === 'bankrupt');
  return index < 0 ? undefined : { event: events[index]!, index };
}

/** 사흘의 첫날(거래일 번호). 열리지 않는 판이면 없다 */
export function threeDaysStart(a: ThreeDaysAccount, calendar: Calendar): number | undefined {
  const age = a.lifeEventAge;
  if (!isNewStoryMarket(calendar) || !THREE_DAYS_AGES.some(item => item === age) || a.lifeEventDays === undefined) return;
  const first = firstBankrupt(a);
  if (!first || first.event.age !== age) return;
  const day = calendar.indexOf(first.event.date);
  if (day < a.startDay) return;
  const start = day + 1;
  const last = a.startDay + a.lifeEventDays - 1;
  return last - start + 1 >= MIN_DAYS_LEFT ? start : undefined;
}

/**
 * 그날 사흘이 진행 중인지. 진행 중에는 점심 내기, 응모 안내, 인증방 초대를 열지 않고
 * 통장의 첫 전화와 「돌아온 사람」의 첫 카드를 뒤로 민다(대본 0편 5절).
 */
export function threeDaysActive(a: ThreeDaysAccount, calendar: Calendar, day: number): boolean {
  const start = threeDaysStart(a, calendar);
  return start !== undefined && day >= start && day < start + THREE_DAYS_SPAN;
}

/**
 * 사흘 카드의 조건에 쓰는 기록. 저장된 생활 기록이 아니라 계좌에서 읽는다.
 * - `@three-days:open` 이 장에 사흘이 열렸다
 * - `@three-days:credit` 반대매매로 시작한 파산(2절의 판정)
 * - `@three-days:kept` 조정 없이 빚이 그대로 남은 파산
 * - `@three-days:first-job` 지금 첫 직장에 다닌다
 * - `@three-days:jobless` 지금 다니는 직장이 없다
 * - `@three-days:clothes` 내놓을 옷이 있다(`threeDaysOutfit`)
 * - `@three-days:outfit-owned` 중고로 올린 옷이 지금 옷장에 있다. 판 뒤 상점에서 다시 산 판도 든다
 */
export function threeDaysContext(a: ThreeDaysAccount, calendar: Calendar): string[] {
  const start = threeDaysStart(a, calendar);
  if (start === undefined) return [];
  const context = ['@three-days:open'];
  const { event, index } = firstBankrupt(a)!;
  const events = a.recovery!.events;
  const grace = events.slice(0, index).filter(item => item.kind === 'grace' && item.age === event.age).at(-1);
  const bankruptDay = start - 1;
  const graceDay = grace ? calendar.indexOf(grace.date) : -1;
  const from = (graceDay >= 0 ? graceDay : bankruptDay) - CREDIT_LOOKBACK;
  if ((a.ledger ?? []).some(entry => entry.kind === 'sell' && entry.forced && entry.day >= from && entry.day <= bankruptDay)) {
    context.push('@three-days:credit');
  }
  if (!(event.adjusted && event.adjusted > 0)) context.push('@three-days:kept');
  const employed = isEmployed({ employment: a.employment, retired: a.retired });
  if (employed && employmentStoryWorkplace({ employment: a.employment }) === FIRST_EMPLOYER.id) context.push('@three-days:first-job');
  if (!employed) context.push('@three-days:jobless');
  if (threeDaysOutfit(a, calendar)) context.push('@three-days:clothes');
  if (a.outfitSale && a.ownedWardrobe?.includes(a.outfitSale.item)) context.push('@three-days:outfit-owned');
  return context;
}

/**
 * 옷 길에서 내놓는 옷(대본 2편 5절). 올린 뒤에는 올린 옷(`outfitSale`)이고, 올리기 전에는 옷장에서 고른다.
 * 상점에서 산 윗옷 가운데 첫날의 계절에 입을 만한 것(`seasons`) 중 가장 비싼 것, 값이 같으면 나중에 산 것이다. 없으면 옷 길이 없다.
 */
export function threeDaysOutfit(a: ThreeDaysAccount, calendar: Calendar): { item: WardrobeOutfitItem; value: number } | undefined {
  if (a.outfitSale) {
    const item = wardrobeOutfitItem(a.outfitSale.item);
    return item && { item, value: a.outfitSale.value };
  }
  const start = threeDaysStart(a, calendar);
  if (start === undefined) return;
  const season = wardrobeSeason(Number(calendar.dateOf(start).slice(5, 7)));
  let best: WardrobeOutfitItem | undefined;
  for (const id of a.ownedWardrobe ?? []) {
    const item = wardrobeOutfitItem(id);
    if (item && (item.seasons as readonly string[]).includes(season) && (!best || item.price >= best.price)) best = item;
  }
  return best && { item: best, value: wardrobeResaleValue(best) };
}

/**
 * 다시 주식을 산 날: 첫날에서 `after` 거래일 뒤(그날 포함)부터 처음 매수한 날과 그 종목.
 * 같은 장의 매매 기록만 읽으므로 장이 바뀌면 없다.
 */
export function threeDaysRebuy(a: ThreeDaysAccount, calendar: Calendar, after: number): { day: number; stock: string } | undefined {
  const start = threeDaysStart(a, calendar);
  if (start === undefined) return;
  const buy = (a.ledger ?? []).find(entry => entry.kind === 'buy' && entry.stock && entry.day >= start + after);
  return buy ? { day: buy.day, stock: buy.stock! } : undefined;
}

/** 「다시 산 날」 카드의 시작(`{ rebuy, after }`). 나이와 상관없이 같은 시작 몇 가지뿐이다 */
const REBUY_STARTS = [...new Map(Object.values(THREE_DAYS_CARDS).flatMap(card => 'rebuy' in card.start
  ? [[`${card.start.rebuy}:${card.start.after}`, card.start] as const] : [])).values()];

/**
 * 그날 「다시 산 날」 카드(동기에게 보낸 문자, 반장님의 답장)가 열릴 수 있는지. 매수로 정해지는 날이라 달력으로 미리 알 수 없다.
 * 길(동기·새벽 일)과 상관없이 센다. 점심 내기가 이날 쉰다(0편 5절 「다른 이야기 카드가 열리는 날」).
 */
export function threeDaysRebuyCardOn(a: ThreeDaysAccount, calendar: Calendar, day: number): boolean {
  if (threeDaysStart(a, calendar) === undefined) return false;
  return REBUY_STARTS.some(start => {
    const rebuy = threeDaysRebuy(a, calendar, start.after);
    return rebuy !== undefined && rebuy.day + start.rebuy === day;
  });
}

/** 새벽 일을 고른 판에서 그날 아침 일당이 들어오는지 */
export function dawnShiftPays(a: Pick<Account, 'dawnShift'>, day: number): boolean {
  return a.dawnShift !== undefined && day > a.dawnShift && day <= a.dawnShift + 3;
}
