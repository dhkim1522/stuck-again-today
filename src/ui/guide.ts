// 처음 안내 (V1-3): src/data/guide.ts의 안내 한 줄을 그 상황이 처음 왔을 때 한 번만 띄운다.
// 상태로 알 수 있는 것(아침, 폰을 열었음, 자정 넘김, 월급날, 마이너스, 상·하한가, 폰을 세 번 열었음)은 여기서 매번 보고,
// 순간에 일어나는 것(소문·공식 발표·생활 카드가 뜸, 체결 화면을 닫음, 결산을 닫음, 요약을 닫음)은 그 자리에서 fireGuide를 부른다.

import { GUIDE, type GuideLine } from '../data/guide.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { fireGuide, type Game } from './game.ts';
import { quote } from './market.ts';

export function checkGuides(g: Game, t: GameTime, ui: { open: boolean; anim: boolean }): void {
  const a = g.account;
  // 처음 시작한 날, 기상 연출(알람)이 끝난 뒤
  if (!ui.anim && t.day === a.startDay) fireGuide(g, 'first-morning');
  if (ui.open) fireGuide(g, 'first-phone');
  if (t.minute >= 24 * 60) fireGuide(g, 'first-late');
  if (a.ledger.some((e) => e.kind === 'salary' && e.day === t.day)) fireGuide(g, 'first-payday');
  if (a.cash < 0) fireGuide(g, 'first-minus');
  if (g.guide.opens >= 3 && !g.guide.usedFull) fireGuide(g, 'first-bigmode');
  if (isMarketOpen(t.minute) && [...Object.keys(a.holdings), ...a.watch].some((id) => quote(id, t).limit)) fireGuide(g, 'first-limit');
}

/** 다음에 띄울 안내 (같은 때 둘이면 order가 작은 것부터) */
export function nextGuide(g: Game): GuideLine | undefined {
  return GUIDE.filter((x) => g.guidePending.includes(x.id)).sort((x, y) => x.order - y.order)[0];
}
