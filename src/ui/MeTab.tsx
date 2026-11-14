// 내 정보 탭: 총자산, 사건 도감 들머리, 이번 달 살림(월급·월세·생활비·생활 카드), 지난 결산, 꿈이었다. 시안: docs/pixel/phone.src.html, codex.src.html
// 돈이 들고 나는 것은 등락 색을 쓰지 않는다(들어오는 돈은 --sun에 +, 나가는 돈은 본문 색에 -). 빨강·파랑은 투자 결과에만.

import { useState } from 'react';
import { MONEY } from '../data/money.ts';
import { dateToEpochDay, epochDayToDate, type Calendar } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { dreamReset, livingCosts, portfolio, type Account } from '../engine/player.ts';
import { MILESTONES } from '../data/milestones.ts';
import { dateLabel, tone, won } from './format.ts';
import { devFlags, save, world, type Game } from './game.ts';
import { track } from './metrics.ts';
import { askNotify, canNotify, declineNotify, notifyState } from './notify.ts';
import { DexEntryCard, DexView } from './DexView.tsx';
import './me.css';

/** 214000 → '+214,000원', -64200 → '-64,200원' (부호는 금액 쪽에만) */
export function signedWon(n: number): string {
  const r = Math.round(n);
  return `${r > 0 ? '+' : r < 0 ? '-' : ''}${won(Math.abs(r))}원`;
}

/** 0.043 → '4.3%' (부호 없이. 금액 옆 괄호 안에 쓴다) */
export function plainPct(rate: number): string {
  return `${(Math.abs(Math.round(rate * 1000)) / 10).toFixed(1)}%`;
}

/** 그달의 n일. 쉬는 날이면 앞당기거나(earlier) 미룬다(later). conditions.ts의 월급날·월세 내는 날과 같은 규칙 */
function monthDay(calendar: Calendar, month: string, day: number, shift: 'earlier' | 'later'): number {
  let ed = dateToEpochDay(`${month}-${String(day).padStart(2, '0')}`);
  while (!calendar.isTradingEpochDay(ed)) ed += shift === 'earlier' ? -1 : 1;
  return ed;
}

/** '2026-11' → '2026-12' */
function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

export interface MonthBudget {
  /** 'YYYY-MM' */
  month: string;
  salary: {
    /** 이번 달 받은 월급 (원). 아직이면 0 */
    amount: number;
    received: boolean;
    /** 이번 달 월급날이 이미 지났는데 받지 않았다 (월급날 뒤에 시작) */
    nextMonth: boolean;
    /** 다음 월급날까지 남은 날 (받았으면 다음 달 월급날까지) */
    daysLeft: number;
  };
  rent: {
    /** 이번 달 낸 월세 (음수). 아직이면 0 */
    amount: number;
    paid: boolean;
    /** 이번 달 월세 내는 날이 지난 뒤에 시작해서 다음 달부터 낸다 */
    nextMonth: boolean;
  };
  living: {
    /** 이번 달 생활비 합 (음수) */
    amount: number;
    /** 이번 달 생활비를 낸 날 수 (주말에 몰아 낸 것도 날짜별로 센다) */
    days: number;
  };
  card: {
    /** 이번 달 생활 카드로 들고 난 돈의 합 */
    amount: number;
    count: number;
  };
}

/** 지금 게임 날짜가 속한 달의 살림: 장부(ledger)에서 그달의 월급·월세·생활비·생활 카드를 모은다 */
export function monthBudget(a: Account, calendar: Calendar, t: GameTime): MonthBudget {
  const today = calendar.epochDayOf(t.day);
  const month = epochDayToDate(today).slice(0, 7);
  const inMonth = (ed: number) => epochDayToDate(ed).slice(0, 7) === month;
  const b: MonthBudget = {
    month,
    salary: { amount: 0, received: false, nextMonth: false, daysLeft: 0 },
    rent: { amount: 0, paid: false, nextMonth: false },
    living: { amount: 0, days: 0 },
    card: { amount: 0, count: 0 },
  };
  for (const e of a.ledger) {
    const ed = calendar.epochDayOf(e.day);
    if (e.kind === 'living') {
      // 월요일 아침에는 주말치까지 한꺼번에 나간다: 지난달 날짜에 해당하는 몫은 뺀다
      const n = Math.max(1, Math.round(-e.amount / MONEY.livingPerDay));
      let k = 0;
      for (let d = ed - n + 1; d <= ed; d++) if (inMonth(d)) k++;
      b.living.amount += (e.amount * k) / n;
      b.living.days += k;
      continue;
    }
    if (!inMonth(ed)) continue;
    if (e.kind === 'salary') b.salary.amount += e.amount;
    else if (e.kind === 'rent') b.rent.amount += e.amount;
    else if (e.kind === 'card') {
      b.card.amount += e.amount;
      b.card.count++;
    }
  }
  b.living.amount = Math.round(b.living.amount);

  const payday = monthDay(calendar, month, 25, 'earlier');
  b.salary.received = b.salary.amount !== 0;
  b.salary.nextMonth = !b.salary.received && today > payday;
  const nextPayday = b.salary.received || today > payday ? monthDay(calendar, nextMonth(month), 25, 'earlier') : payday;
  b.salary.daysLeft = nextPayday - today;

  const rentday = monthDay(calendar, month, 1, 'later');
  b.rent.paid = b.rent.amount !== 0;
  b.rent.nextMonth = !b.rent.paid && today > rentday;
  return b;
}

/** 돈 한 줄의 색: 들어오는 돈은 --sun, 나가는 돈은 본문 색 */
const flowTone = (n: number) => (n > 0 ? 'in' : '');

export function MeTab({ game, t, onChange }: { game: Game; t: GameTime; onChange: () => void }) {
  const [asking, setAsking] = useState(() => devFlags.includes('dream'));
  // 사건 도감: 탭 안을 채운다. 내 정보는 숨겨 두기만 해서 돌아오면 보던 자리 그대로
  const [dex, setDex] = useState(() => devFlags.includes('dex'));
  const a = game.account;
  const p = portfolio(a, world, t);
  const diff = p.total - MONEY.startCash;
  const b = monthBudget(a, world.calendar, t);
  const past = a.days.slice(-7).reverse();
  const startMan = MONEY.startCash / 10_000;

  const wake = () => {
    dreamReset(a, world, t);
    track('reset');
    save(game);
    setAsking(false);
    onChange();
  };

  // 월급: 받았으면 받은 돈, 아직이면 들어올 돈을 흐리게
  const salaryLeft = b.salary.daysLeft === 0 ? '오늘' : `${b.salary.daysLeft}일 남음`;
  const salaryNote = b.salary.received ? '이번 달 받음' : b.salary.nextMonth ? '다음 달부터' : '아직이에요';
  const rentNote = b.rent.paid ? '이번 달 냄' : b.rent.nextMonth ? '다음 달부터' : '아직이에요';

  return (
    <>
      {dex && <DexView game={game} onBack={() => setDex(false)} />}
      <div className="pane me" hidden={dex}>
        <div className="ttl">
          <span className="t14">내 정보</span>
        </div>
        <StageBox game={game} total={p.total} />
        <div className="box px6">
          <div className="kv">
            <span className="t9 sub">총자산</span>
            <span className="t14 total">
              {won(p.total)}
              <small>원</small>
            </span>
          </div>
          <div className="kv">
            <span className="t9 sub">주식</span>
            <span className="t11">{won(p.stocks)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">현금</span>
            <span className={`t11${p.cash < 0 ? ' up' : ''}`}>{won(p.cash)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">처음보다</span>
            <span className={`t11 ${tone(Math.round(diff))}`}>
              {signedWon(diff)} ({plainPct(diff / MONEY.startCash)})
            </span>
          </div>
        </div>
        <DexEntryCard game={game} onOpen={() => setDex(true)} />

        <span className="t9 sub day">이번 달 살림</span>
        <div className="box px6">
          <div className="kv">
            <span className="t11">월급</span>
            <span className={`t11 ${b.salary.received ? flowTone(b.salary.amount) : 'sub'}`}>
              {signedWon(b.salary.received ? b.salary.amount : MONEY.salary)}
            </span>
          </div>
          <div className="kv sub-kv">
            <span className="t9 sub">{b.salary.received ? '매달 25일' : `매달 25일 · ${salaryLeft}`}</span>
            <span className="t9 sub">{salaryNote}</span>
          </div>
          <div className="kv">
            <span className="t11">월세</span>
            <span className={`t11${b.rent.paid ? '' : ' sub'}`}>{signedWon(b.rent.paid ? b.rent.amount : -livingCosts(a).rent)}</span>
          </div>
          <div className="kv sub-kv">
            <span className="t9 sub">매달 1일</span>
            <span className="t9 sub">{rentNote}</span>
          </div>
          <div className="kv">
            <span className="t11">생활비</span>
            <span className="t11">{signedWon(b.living.amount)}</span>
          </div>
          <div className="kv sub-kv">
            <span className="t9 sub">
              하루 {won(livingCosts(a).livingPerDay)}원 · {b.living.days}일째
            </span>
            <span className="t9 sub">매일 빠져요</span>
          </div>
          {b.card.count > 0 && (
            <>
              <div className="kv">
                <span className="t11">생활 카드</span>
                <span className={`t11 ${flowTone(b.card.amount)}`}>{signedWon(b.card.amount)}</span>
              </div>
              <div className="kv sub-kv">
                <span className="t9 sub">이번 달 {b.card.count}번</span>
              </div>
            </>
          )}
        </div>

        <span className="t9 sub day">지난 결산</span>
        <div className="box px6">
          {past.length === 0 && <span className="t9 sub">아직 결산이 없어요. 20시에 첫 결산이 나와요</span>}
          {past.map((d) => (
            <div key={d.day} className="past">
              <div className="kv">
                <span className="t9 sub">{dateLabel(d.date)}</span>
                <span className={`t11 ${tone(Math.round(d.pnl))}`}>{signedWon(d.pnl)}</span>
              </div>
              <span className="t9 line">{d.line}</span>
            </div>
          ))}
        </div>

        {canNotify() && (
          <div className="box px6 kv notify-row">
            <span className="col">
              <span className="t11">알림</span>
              <span className="t9 sub">켜 둔 채 다른 창을 볼 때만</span>
            </span>
            <button
              type="button"
              className={`btn px6 t9${notifyState(game).on ? ' main' : ''}`}
              onClick={() => {
                if (notifyState(game).on) {
                  declineNotify(game);
                  onChange();
                } else void askNotify(game).then(onChange);
              }}
            >
              {notifyState(game).on ? '켜짐' : '꺼짐'}
            </button>
          </div>
        )}
        <button type="button" className="dream px6 t11" onClick={() => setAsking(true)}>
          꿈이었다
        </button>
        <span className="t9 sub dream-note">내 재산만 처음으로 돌아가요</span>

        {asking && (
          <div className="confirm" role="dialog" aria-modal="true" aria-labelledby="dream-ttl">
            <span className="t14" id="dream-ttl">
              전부 꿈이었다면
            </span>
            <span className="t9 sub txt">
              내 주식과 현금이 처음 {startMan}만 원으로 돌아가요. 세상의 주가와 사건은 그대로 흘러가요. 되돌릴 수 없어요.
            </span>
            <div className="btns">
              <button type="button" className="btn px6 t11" onClick={() => setAsking(false)}>
                그만두기
              </button>
              <button type="button" className="btn main px6 t11b" onClick={wake}>
                꿈에서 깨기
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/**
 * 자산 단계 (V2-1, 시안 docs/pixel/milestone.src.html "내 정보"): 다음 단계까지의 막대(16칸으로 끊어 채움)와 단계 목록.
 * 아직 안 넘은 단계는 내용을 숨긴다("넘으면 무슨 일이 생긴다", 그다음은 ?).
 */
function StageBox({ game, total }: { game: Game; total: number }) {
  // 아직 켜지지 않은 단계(그림이 없는 갈림길)도 "다음 단계"로는 보인다(내용은 "아직 모른다")
  const steps = [...MILESTONES].sort((x, y) => x.at - y.at);
  const forks = game.account.forks ?? [];
  const passed = (id: string) => forks.find((f) => f.id === id && !f.pending);
  const next = steps.find((m) => !passed(m.id));
  const fill = next ? Math.round(Math.max(0, Math.min(1, total / next.at)) * 16) / 16 : 1;
  return (
    <div className="box px6 stage-box">
      <div className="kv">
        <span className="t9 sub">내 자산</span>
        <span className="t14">{won(total)}원</span>
      </div>
      <div className="stage-bar" role="img" aria-label={next ? `다음 단계까지 ${Math.round(fill * 100)}%` : '모든 단계를 넘었어요'}>
        <i style={{ width: `${fill * 100}%` }} />
      </div>
      {next && (
        <div className="kv wrap">
          <span className="t9 sub">다음 단계 · {next.name}</span>
          <span className="t9">{total >= next.at ? '넘었어요' : `${won(next.at - total)}원 남음`}</span>
        </div>
      )}
      <span className="t9 sub">자산 단계</span>
      <ul className="steps">
        <li className="done">
          <i className="mk" />
          <span className="c">
            <span className="t11">시작</span>
            <span className="t9 sub">원룸, 지하철 출근</span>
          </span>
        </li>
        {steps.map((m) => {
          const f = passed(m.id);
          const isNext = m === next;
          if (!f && !isNext && next && m.at > next.at) return null;
          return (
            <li key={m.id} className={f ? 'done' : isNext ? 'now' : ''}>
              <i className="mk" />
              <span className="c">
                <span className="t11">{m.name}</span>
                <span className="t9 sub">{f ? `${f.choice === 'yes' ? m.yes.label : m.no.label} · ${dateLabel(world.calendar.dateOf(f.day))}` : m.on ? '넘으면 무슨 일이 생긴다' : '아직 모른다'}</span>
              </span>
            </li>
          );
        })}
        <li>
          <i className="mk" />
          <span className="c">
            <span className="t11">?</span>
            <span className="t9 sub">그다음</span>
          </span>
        </li>
      </ul>
    </div>
  );
}
