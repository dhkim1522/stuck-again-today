// 결산 카드(V3-1, 시안 docs/pixel/share.src.html)의 붙인 사진 고르기. 그림은 그리지 않고 무엇을 붙일지만 정한다(그리기는 shareCard.ts).
// 순서(디자이너가 정함): ① 그날 가진 종목에 소문·공식 발표가 있었으면 그 사건의 수채화(둘 이상이면 등락이 큰 종목 것)
// ② 아니면 그날 나온 특별 장면 ③ 아니면 그날 저녁의 퇴근길 장면(날씨·물림·계절 판 그대로). 시장 전체 사건은 붙이지 않는다.
// 지난 일기도 같은 규칙: 사건과 퇴근길은 같은 세상에서 다시 계산하고, 특별 장면은 나온 날 남겨 둔 것(game.momentShots)을 쓴다.

import { ACCOUNT_MOOD } from '../data/conditions.ts';
import { eventArtFor } from '../data/eventArt.ts';
import { CARD_CAR, CARD_DEFAULT, SCENES, type SceneRule } from '../data/scenes.ts';
import { TIME } from '../data/time.ts';
import { todayConditions } from '../engine/conditions.ts';
import type { NewsItem } from '../engine/events.ts';
import { sceneVariants, type DayRecord } from '../engine/player.ts';
import { pickScene } from '../engine/scenes.ts';
import { dexName } from './dex.ts';
import { world as legacyWorld, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { settledPhone } from './moments.ts';

export type CardPhoto =
  /** 수채화 사건 그림 (WCScenes 열쇠) */
  | { kind: 'wc'; scene: string; cap: string }
  /** 도트 장면 (PXScenes 열쇠)에서 [x, y]부터 168×108칸 */
  | { kind: 'dot'; scene: string; x: number; y: number; cap: string; opt?: unknown };

/** 퇴근길 장면을 고를 때의 시각 */
const EVENING = 18 * 60 + 30;

/** 그 장면의 장면 목록 줄 (이름 뒤에 Two·Car를 붙인 판이면 붙이기 전 이름의 줄) */
function ruleOf(scene: string): SceneRule | undefined {
  return SCENES.find((r) => r.scene === scene) ?? SCENES.find((r) => r.scene === scene.replace(/(Two|Car)$/, ''));
}

/** 결산 카드 사진으로 잘라 낼 자리 (장면 목록의 card, 없으면 차 안은 CARD_CAR, 그 밖은 기본) */
export function cardCrop(scene: string): [number, number] {
  return ruleOf(scene)?.card ?? (scene.endsWith('Car') ? CARD_CAR : CARD_DEFAULT);
}

/** 그날 가진 종목의 소문·공식 발표 중 그림이 있는 것 하나: 등락이 큰 종목 → 공식 발표 → 늦게 나온 것 */
export function heldEvent(rec: DayRecord, world = legacyWorld): NewsItem | undefined {
  const change = new Map(rec.holdings.map((h) => [h.stock, Math.abs(h.change)]));
  const when = (x: NewsItem) => `${x.date} ${String(x.minute).padStart(5, '0')}`;
  return world
    .day(rec.day)
    .news.filter(
      (x) =>
        (x.date < rec.date || x.minute <= TIME.afterClose) &&
        x.stock &&
        change.has(x.stock) &&
        (x.tag === '소문' || x.tag === '공식 발표') &&
        eventArtFor(x.template, x.stage),
    )
    .sort(
      (a, b) =>
        change.get(b.stock!)! - change.get(a.stock!)! ||
        Number(b.tag === '공식 발표') - Number(a.tag === '공식 발표') ||
        (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0),
    )[0];
}

const weatherCap = (w: string) => (w === 'rain' ? '비 오는 퇴근길' : w === 'snow' ? '눈 오는 퇴근길' : '퇴근길');

/**
 * 그날의 붙인 사진. has(장면 이름)은 그 그림이 있는가 (게임은 PXScenes·WCScenes를 본다).
 * 사진이 없으면(그림이 하나도 없는 시험 환경) 퇴근길 기본 장면 이름을 그대로 준다.
 */
export function cardPhoto(game: Game, rec: DayRecord, has: { dot: (s: string) => boolean; wc: (s: string) => boolean } = { dot: () => true, wc: () => true }): CardPhoto {
  const a = game.account;
  const t = { day: rec.day, minute: EVENING };
  // 그날 저녁의 조건: 계좌 상태는 그날 결산과 앞선 결산들로 (지금 계좌가 아니라)
  const prior = a.days.filter((d) => d.day < rec.day).slice(-(ACCOUNT_MOOD.recentDays - 1));
  const recent = prior.reduce((r, d) => r * (1 + d.pnlRate), 1 + rec.pnlRate) - 1;
  const cond = todayConditions(game.world, t, { account: { today: rec.pnlRate, recent }, playerStartDay: a.startDay });

  // ① 가진 종목의 사건
  const ev = heldEvent(rec, game.world);
  const art = ev && eventArtFor(ev.template, ev.stage);
  if (ev && art && has.wc(art.scene)) {
    const name = dexName(ev.template).replace(/○○\s*/g, '').trim();
    return { kind: 'wc', scene: art.scene, cap: `${stockOf(ev.stock!).name} ${name}` };
  }

  // ② 그날 나온 특별 장면
  const shot = game.momentShots?.[rec.day];
  if (shot && has.dot(shot.scene)) {
    const [x, y] = cardCrop(shot.scene);
    // 폰의 계좌 등락·손익은 장면이 나온 때가 아니라 그날 결산 값으로 (카드의 "오늘의 손익"과 같게, moments.ts settledPhone)
    const rule = ruleOf(shot.scene);
    return { kind: 'dot', scene: shot.scene, x, y, opt: settledPhone(rule?.moment?.[0], shot.opt, rec), cap: rule?.cardCap ?? weatherCap(cond.weather) };
  }

  // ③ 그날 저녁의 퇴근길 (그날까지 고른 갈림길의 판으로)
  const variants = sceneVariants({ ...a, forks: (a.forks ?? []).filter((f) => f.day <= rec.day) });
  const base = pickScene(cond, SCENES, variants)?.scene ?? 'nightClear';
  const scene = variants.commute === 'car' && has.dot(`${base}Car`) ? `${base}Car` : base;
  const [x, y] = cardCrop(scene);
  return { kind: 'dot', scene, x, y, cap: weatherCap(cond.weather) };
}
