// 켜 둔 동안의 알림 (V2-2, 기획서 7장 "알림"): 게임을 켜 둔 채 다른 창을 보고 있을 때만 브라우저 알림을 띄운다.
// 닫아 둔 동안의 알림(V3-5)은 push.ts: 로그인해 웹 푸시를 구독한 기기에서는 서버가 같은 규칙으로 보내고 여기는 쉰다(두 번 오지 않게).
// 사용자가 설정에서 켤 때만 알린다.
// 보내는 것과 한도: ① 보유 종목의 소문·공식 발표(하루 2개) ② 보유 종목 ±10%·상한가·하한가(종목마다 하루 한 번)
// ③ 20:00 결산 도착(하루 1개) ④ 월급날 아침(달 1개). 하루 합쳐 4개. 현실 23:00~07:00에는 보내지 않고 아침에 하나로 모은다.
// 글은 src/data/notices.ts.

import { fillNotice, NOTICES } from '../data/notices.ts';
import { isNotificationQuietTime, NOTIFICATION_POLICY } from '../data/notificationPolicy.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { retireOfferBonusNotice } from './earlyRetirement.ts';
import { pct, won } from './format.ts';
import { save, world, type Game } from './game.ts';
import { quote, stockOf, type Quote } from './market.ts';
import { newsBetween } from './news.ts';
import { marginCallText, marginShortText } from './credit.ts';

export interface NotifyState {
  on: boolean;
  /** 한 번 물어봤다 */
  asked: boolean;
  /** 아래 셈이 어느 현실 날짜의 것인가 */
  date: string;
  sent: number;
  news: number;
  settle: boolean;
  /** 오늘 알린 종목 (±10%·상·하한가) */
  moved: string[];
  /** 마지막으로 월급날을 알린 달 'YYYY-MM' (게임 날짜) */
  payday: string;
  /** 밤에 못 보낸 것 수 */
  quiet: number;
  /** 마지막으로 신용 반대매매를 알린 거래일 */
  margin?: number;
}

/** 이 기기에 웹 푸시 구독이 있어 서버가 보낸다 (push.ts가 정한다) */
let pushOn = false;
/** 보유 종목 급등락: 상·하한가거나 ±10%. 지켜보기도 여기서 멈춘다(watch.ts) */
export const BIG_MOVE = 0.1;
export function isBigMove(q: Pick<Quote, 'limit' | 'change'>): boolean {
  return !!q.limit || Math.abs(q.change) >= BIG_MOVE;
}

export function setPushOn(on: boolean): void {
  pushOn = on;
}

/** 알림을 켜거나 껐을 때 (push.ts가 구독을 맞춘다) */
const listeners = new Set<() => void>();
export function onNotifyChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
const changed = () => {
  for (const f of listeners) f();
};

export function notifyState(g: Game): NotifyState {
  g.notify ??= { on: false, asked: false, date: '', sent: 0, news: 0, settle: false, moved: [], payday: '', quiet: 0 };
  return g.notify;
}

export function canNotify(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** "받기"를 눌렀을 때: 브라우저 허락을 받는다 */
export async function askNotify(g: Game): Promise<boolean> {
  const s = notifyState(g);
  s.asked = true;
  if (!canNotify()) return false;
  const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  s.on = p === 'granted';
  save(g);
  changed();
  return s.on;
}

export function declineNotify(g: Game): void {
  const s = notifyState(g);
  s.asked = true;
  s.on = false;
  save(g);
  changed();
}

function localDate(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function send(g: Game, body: string): void {
  try {
    new Notification(NOTICES.title, { body: `${NOTICES.prefix}${body}`, icon: './icon-192.png', tag: body });
  } catch {
    // 막힌 곳(미리보기 틀 등)이면 조용히 넘어간다
  }
  notifyState(g).sent += 1;
}

/** 지켜보는 동안 from → to 사이에 일어난 일을 (창이 숨겨져 있을 때만) 알린다 */
export function notifyBetween(g: Game, from: GameTime, to: GameTime, hidden: boolean): void {
  const s = notifyState(g);
  if (!s.on || pushOn || !canNotify() || Notification.permission !== 'granted') return;
  const now = new Date();
  const today = localDate(now);
  if (s.date !== today) Object.assign(s, { date: today, sent: 0, news: 0, settle: false, moved: [] });
  const night = isNotificationQuietTime(now.getHours() * 60 + now.getMinutes());
  // 밤이 지나면 모아 둔 것을 하나로
  if (!night && s.quiet > 0 && hidden && s.sent < NOTIFICATION_POLICY.day) {
    send(g, fillNotice(NOTICES.night, { count: s.quiet }));
    s.quiet = 0;
  }
  if (!hidden) return;
  const msgs: { kind: 'news' | 'move' | 'settle' | 'payday' | 'margin'; body: string; key?: string }[] = [];
  // 신용 반대매매 (그날 한 번, 다른 것보다 먼저)
  const margin = s.margin !== to.day ? marginCallText(g.account, to.day) : null;
  if (margin) msgs.push({ kind: 'margin', body: margin });
  const held = g.account.holdings;
  for (const e of newsBetween(from, to)) {
    if (e.item.stock && held[e.item.stock] && (e.item.tag === '소문' || e.item.tag === '공식 발표')) {
      msgs.push({ kind: 'news', body: fillNotice(NOTICES.news, { stock: stockOf(e.item.stock).name, tag: e.item.tag, title: e.item.title }) });
    }
  }
  if (isMarketOpen(to.minute)) {
    for (const id of Object.keys(held)) {
      if (s.moved.includes(id)) continue;
      const q = quote(id, to);
      if (isBigMove(q)) {
        const text = q.limit === 'upper' ? NOTICES.upper : q.limit === 'lower' ? NOTICES.lower : NOTICES.move;
        msgs.push({ kind: 'move', key: id, body: fillNotice(text, { stock: q.stock.name, change: pct(q.change) }) });
      }
    }
  }
  if (from.day === to.day && from.minute < 20 * 60 && to.minute >= 20 * 60 && !s.settle) {
    const rec = g.account.days.find((d) => d.day === to.day);
    // 신용 담보 부족이면 결산 알림 대신 반대매매 예고
    if (rec) msgs.push({ kind: 'settle', body: rec.credit?.short ? marginShortText(rec.credit.ratio) : fillNotice(NOTICES.settle, { pnl: `${rec.pnl >= 0 ? '+' : '-'}${won(Math.abs(rec.pnl))}원` }) });
  }
  const month = world.calendar.dateOf(to.day).slice(0, 7);
  if (s.payday !== month && g.account.ledger.some((e) => e.kind === 'salary' && e.day === to.day)) {
    const bonus = retireOfferBonusNotice(g.account, to.day);
    msgs.push({ kind: 'payday', body: bonus ?? NOTICES.payday });
  }
  for (const m of msgs) {
    if (m.kind === 'news' && s.news >= NOTIFICATION_POLICY.news) continue;
    if (m.kind === 'settle') s.settle = true;
    if (m.kind === 'payday') s.payday = month;
    if (m.kind === 'margin') s.margin = to.day;
    if (m.key) s.moved.push(m.key);
    if (s.sent >= NOTIFICATION_POLICY.day) continue;
    if (night) {
      s.quiet += 1;
      continue;
    }
    if (m.kind === 'news') s.news += 1;
    send(g, m.body);
  }
  if (msgs.length) save(g);
}
