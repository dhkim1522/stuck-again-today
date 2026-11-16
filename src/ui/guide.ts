// 처음 안내 (V1-3): src/data/guide.ts의 안내 한 줄을 그 상황이 처음 왔을 때 한 번만 띄운다.
// 상태로 알 수 있는 것(아침, 폰을 열었음, 자정 넘김, 월급날, 마이너스, 상·하한가)은 여기서 매번 보고,
// 순간에 일어나는 것(소문·공식 발표·생활 카드가 뜸, 체결 화면을 닫음, 결산을 닫음, 요약을 닫음)은 그 자리에서 fireGuide를 부른다.
// 'first-bigmode'(크게 버튼 안내)는 폰 모드 버튼을 없애서 띄우지 않는다(2026-11-14).
// 폰·출근(first-morning)·종목 매수(first-phone)·산 뒤(first-buy)·결산 뒤 잠자기(first-close)는 첫날 따라 하기가 맡는다(2026-11-17, firstDay.ts).

import { GUIDE, type GuideLine } from '../data/guide.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { firstDayOn } from './firstDay.ts';
import { fireGuide, type Game } from './game.ts';
import { quote } from './market.ts';

/** ui.speed: 위쪽 배속 단추가 보인다, ui.ff: 그 옆 ▶▶|(다음 소식까지 감기)가 보인다 */
export function checkGuides(g: Game, t: GameTime, ui: { open: boolean; anim: boolean; speed?: boolean; ff?: boolean }): void {
  const a = g.account;
  const fd = g.guide.firstDay;
  const tutorial = firstDayOn(g);
  // 세상이 새로 열렸다 (예전 세상의 저장으로 처음 연 사람, game.ts renewed): 볼 때까지
  if (!ui.anim && g.guide.renewed) fireGuide(g, 'new-world');
  // 배속: 따라 하기에서 못 본 사람(건너뛰었거나 예전부터 하던 사람)에게 단추가 보일 때 한 번
  if (!ui.anim && !tutorial && ui.speed && !fd?.done.includes('speed')) fireGuide(g, 'first-speed');
  // ▶▶|: 그 단추가 생기기 전에 배속 안내를 본 사람에게 한 번 (지금의 배속 안내는 ▶▶|도 말하므로 그걸 본 사람은 본 것으로, game.ts seeGuide·firstDay.ts passStep)
  if (!ui.anim && !tutorial && ui.ff) fireGuide(g, 'first-ff');
  // 오른쪽 위 아이콘 셋(수첩·친구·설정): 따라 하기가 끝난 다음 날 아침. 예전부터 하던 사람은 다음에 열 때 한 번
  if (!ui.anim && !tutorial && (fd?.end == null || t.day > fd.end)) {
    fireGuide(g, 'first-icons');
    fireGuide(g, 'first-friends');
  }
  if (t.minute >= 24 * 60) fireGuide(g, 'first-late');
  if (a.ledger.some((e) => e.kind === 'salary' && e.day === t.day)) fireGuide(g, 'first-payday');
  if (a.cash < 0) fireGuide(g, 'first-minus');
  if (isMarketOpen(t.minute) && [...Object.keys(a.holdings), ...a.watch].some((id) => quote(id, t).limit)) fireGuide(g, 'first-limit');
}

/** 그 자리에서 바로 보여야 하는 안내: 떠 있던 다른 안내를 밀어내고 먼저 뜬다 (신용을 처음 고른 때의 위험 안내) */
const AT_ONCE = ['first-credit'];

/** 다음에 띄울 안내 (바로 보여야 하는 것 먼저, 그다음 같은 때 둘이면 order가 작은 것부터) */
export function nextGuide(g: Game): GuideLine | undefined {
  const pending = GUIDE.filter((x) => g.guidePending.includes(x.id));
  return pending.find((x) => AT_ONCE.includes(x.id)) ?? pending.sort((x, y) => x.order - y.order)[0];
}

/** 떠 있는 안내(shown)를 밀어낼 안내. 없으면 undefined */
export function urgentGuide(g: Game, shown: string): GuideLine | undefined {
  return GUIDE.find((x) => x.id !== shown && AT_ONCE.includes(x.id) && g.guidePending.includes(x.id));
}
