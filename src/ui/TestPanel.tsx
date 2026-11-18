// 별도 테스트판에서 시간과 속보 연출을 확인한다.

import { useState } from 'react';
import { EVENTS, type EventTemplate } from '../data/events.ts';
import { LIFE_CARDS, type LifeCard } from '../data/lifeCards.ts';
import { PEOPLE } from '../data/people.ts';
import type { SectorId } from '../data/sectors.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import type { CardShown } from '../engine/player.ts';
import type { Level } from './breaking.ts';
import { setSpeed, skipMinutes, skipTo, skipToMorning, world, type Game } from './game.ts';
import type { NewsEntry } from './news.ts';

const SKIPS: [string, number][] = [
  ['+10분', 10],
  ['+1시간', 60],
  ['+3시간', 180],
];
const JUMPS: [string, number][] = [
  ['08:00', 8 * 60],
  ['09:00', 9 * 60],
  ['12:00', 12 * 60],
  ['15:30', 15 * 60 + 30],
  ['19:59', 19 * 60 + 59],
  ['23:50', 23 * 60 + 50],
];
const SPEEDS = [10, 60, 600];
const DEFAULT_EVENT = EVENTS.find((event) => event.id === 'earnings') ?? EVENTS[0]!;

type PreviewLevel = Level | 0;

interface TestPaneProps {
  game: Game;
  t: GameTime;
  onChange: () => void;
  canFastForward: boolean;
  onFastForward: () => void;
  onTestEvent: (entry: NewsEntry, level: PreviewLevel) => void;
  onTestLifeCard: (card: CardShown) => void;
}

/** 게임 원본 문구·단계·삽화를 읽어 현재 시세에서 재현한다. 시장의 소식이나 가격은 바꾸지 않는다. */
function eventSample(template: EventTemplate, stageId: string, t: GameTime): NewsEntry {
  const stage = template.stages[stageId]!;
  const date = world.calendar.dateOf(t.day);
  const pick = template.pick;
  const stock = template.layer === 'company' ? world.listedOn(date).find((s) => (
    (!pick?.sectors || pick.sectors.includes(s.sector)) &&
    (!pick?.characters || pick.characters.includes(s.character)) &&
    (!pick?.tags || pick.tags.some((tag) => s.tags?.includes(tag)))
  )) : undefined;
  const sectors = Object.entries(template.impact.sectors ?? {})
    .sort((a, b) => Math.abs(b[1]!) - Math.abs(a[1]!))
    .map(([sector]) => sector as SectorId);
  if (stock && !sectors.includes(stock.sector)) sectors.unshift(stock.sector);

  const fill = (s: string) => s.replaceAll('{stock}', stock?.name ?? '').replaceAll('{person}', PEOPLE[0]!);
  const story = `preview.${template.id}`;
  return {
    day: t.day,
    item: {
      id: `${story}:${stageId}`,
      story,
      template: template.id,
      layer: template.layer,
      stage: stageId,
      tag: stage.tag,
      title: fill(stage.title),
      body: fill(stage.body),
      date,
      minute: t.minute,
      stock: stock?.id,
      sectors,
      direction: Math.sign(stage.impact ?? stage.shock ?? stage.hype ?? 0),
    },
  };
}

function lifeSample(card: LifeCard, t: GameTime): CardShown {
  const needsStock = card.text.includes('{stock}') || card.choices?.some((choice) => choice.effect === 'watchTip');
  const stock = needsStock ? world.listedOn(world.calendar.dateOf(t.day))[0]?.id : undefined;
  return { key: `preview:${card.id}`, card: card.id, day: t.day, minute: t.minute, stock, pending: !!card.choices };
}

export function TestPane({ game, t, onChange, canFastForward, onFastForward, onTestEvent, onTestLifeCard }: TestPaneProps) {
  const [template, setTemplate] = useState(DEFAULT_EVENT);
  const [stage, setStage] = useState(template.start);
  const [level, setLevel] = useState<PreviewLevel>(0);
  const [lifeCard, setLifeCard] = useState(LIFE_CARDS[0]!);
  const run = (f: () => void) => {
    f();
    onChange();
  };
  return (
    <section className="set-pane" role="tabpanel" aria-label="테스트 도구">
      <div className="tnow">
        <span className="t11">지금 {formatMinute(t.minute)}</span>
      </div>
      <span className="t9 tlab">속보 재현</span>
      <div className="test-event-options">
        <label>
          <span>사건</span>
          <select aria-label="사건" value={template.id} onChange={(event) => {
            const next = EVENTS.find((item) => item.id === event.currentTarget.value);
            if (!next) return;
            setTemplate(next);
            setStage(next.start);
          }}>
            {EVENTS.map((item) => <option key={item.id} value={item.id}>{item.name ?? item.stages[item.start]!.title}</option>)}
          </select>
        </label>
        <label>
          <span>보도 단계</span>
          <select aria-label="보도 단계" value={stage} onChange={(event) => setStage(event.currentTarget.value)}>
            {Object.entries(template.stages).map(([id, step]) => (
              <option key={id} value={id}>{step.tag} · {step.title.replace(/^\{stock\}[, ]+/, '').replaceAll('{person}', PEOPLE[0]!)}</option>
            ))}
          </select>
        </label>
        <label>
          <span>속보 연출</span>
          <select aria-label="속보 연출" value={level} onChange={(event) => setLevel(Number(event.currentTarget.value) as PreviewLevel)}>
            <option value={0}>기본</option>
            <option value={1}>보통</option>
            <option value={2}>내 종목</option>
            <option value={3}>큰 사건</option>
          </select>
        </label>
        <button type="button" className="tb px6 t9" onClick={() => onTestEvent(eventSample(template, stage, t), level)}>
          속보 미리 보기
        </button>
      </div>
      <span className="t9 tlab">생활 이벤트</span>
      <div className="test-event-options">
        <label>
          <span>생활 카드</span>
          <select aria-label="생활 카드" value={lifeCard.id} onChange={(event) => {
            const next = LIFE_CARDS.find((item) => item.id === event.currentTarget.value);
            if (next) setLifeCard(next);
          }}>
            {LIFE_CARDS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <button type="button" className="tb px6 t9" onClick={() => onTestLifeCard(lifeSample(lifeCard, t))}>
          생활 카드 미리 보기
        </button>
      </div>
      <span className="t9 tlab">배속</span>
      <div className="tgrid">
        {SPEEDS.map((x) => (
          <button key={x} type="button" className="tb px6 t9" aria-label={`${x}배속`} aria-pressed={game.clock.speed === x} onClick={() => run(() => setSpeed(game, x))}>
            x{x}
          </button>
        ))}
        {game.clock.speed > 4 && (
          <button type="button" className="tb px6 t9 wide" onClick={() => run(() => setSpeed(game, 1))}>
            x1로 돌아가기
          </button>
        )}
        <button type="button" className="tb px6 t9 wide" disabled={!canFastForward} onClick={onFastForward}>
          다음 소식까지 감기
        </button>
      </div>
      <span className="t9 tlab">시간 넘기기</span>
      <div className="tgrid">
        {SKIPS.map(([label, m]) => (
          <button key={label} type="button" className="tb px6 t9" onClick={() => run(() => skipMinutes(game, m))}>
            {label}
          </button>
        ))}
      </div>
      <span className="t9 tlab">바로 가기</span>
      <div className="tgrid">
        {JUMPS.map(([label, m]) => (
          <button key={label} type="button" className="tb px6 t9" onClick={() => run(() => skipTo(game, m))}>
            {label}
          </button>
        ))}
        <button type="button" className="tb px6 t9 wide" onClick={() => run(() => skipToMorning(game))}>
          다음 날 아침
        </button>
      </div>
    </section>
  );
}
