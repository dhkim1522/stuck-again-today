// 가계부·목표·일기·도감. 수첩을 닫으면 보던 칸과 일기 열람 상태를 기억한다.

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { MILESTONES } from '../data/milestones.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { investProfit, lifeFollowUp, livingCosts, portfolio } from '../engine/player.ts';
import { Icon, paintRows } from './art.tsx';
import { chapterAssetSummary, monthBudget } from './budget.ts';
import { DexView, Stamp } from './DexView.tsx';
import { dateLabel, pct, signedWon, won } from './format.ts';
import type { Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { useDragClose } from './drag.ts';
import { hasNewDiary, NOTE_TABS, seeNoteTab, type NoteTab } from './note.ts';
import { PanelHeader } from './UiChrome.tsx';
import './notebook.css';

const TAB: Record<NoteTab, string> = {
  home: '가계부',
  goal: '목표',
  diary: '일기',
  dex: '도감',
};

const amountTone = (amount: number) => amount > 0 ? 'up' : amount < 0 ? 'down' : 'sub';

/** 눌린 단추로 수첩을 닫을 수 있고, 새 일기가 있으면 점과 접근 이름으로 알린다. */
export function NoteButton({ game, pressed, onPress }: { game: Game; pressed: boolean; onPress: () => void }) {
  const fresh = hasNewDiary(game);
  return (
    <button type="button" className="hbtn" aria-label={fresh ? '수첩, 새 일기 있음' : '수첩'} aria-pressed={pressed} onClick={onPress}>
      <Icon name="notebook" />
      {fresh && <i className="new" aria-hidden="true" />}
    </button>
  );
}

export function Notebook({
  game,
  chapterStartCash,
  t,
  tab,
  enter,
  swap = false,
  closer,
  onTab,
  onClose,
  onChapterAdvance,
}: {
  game: Game;
  chapterStartCash?: number;
  t: GameTime;
  tab: NoteTab;
  /** 위에서 내려앉는 움직임 (화면 확인용 -still이면 없이) */
  enter: boolean;
  /** 설정에서 바로 바꿔 열었다: 덮개는 이미 덮여 있어 다시 어두워지지 않는다 */
  swap?: boolean;
  /** 위쪽 아이콘이 부드럽게 닫을 수 있게 닫기를 건네 둔다 */
  closer?: MutableRefObject<(() => void) | null>;
  onTab: (tab: NoteTab) => void;
  onClose: () => void;
  onChapterAdvance?: () => void;
}) {
  const tabLabel = (k: NoteTab) => k === 'home' && chapterStartCash !== undefined ? '자산 내역' : TAB[k];
  const page = useRef<HTMLDivElement>(null);
  const pickTab = (k: NoteTab) => {
    setFlip((n) => n + 1);
    onTab(k);
  };
  // 다른 칸을 고르면 목록을 맨 위부터 보여 준다.
  const [flip, setFlip] = useState(0);
  useLayoutEffect(() => {
    page.current!.scrollTop = 0;
  }, [tab]);
  // 본 칸을 기억하고, 일기를 펼쳐 둔 동안 새로 나온 결산도 본 것으로
  const days = game.account.days.length;
  useEffect(() => seeNoteTab(game, tab), [game, tab, days]);
  const fresh = hasNewDiary(game);
  // 닫을 때도 폰 시트처럼 부드럽게 올라가 사라진 뒤 닫힌다
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
  const move = leaving ? ' out' : enter ? ' in' : '';
  const shadeMove = leaving ? ' out' : enter && !swap ? ' in' : '';
  // 칸 딱지 줄을 잡고 아래로 끌어 닫는다
  const box = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  useDragClose(tabsRef, box, 'drop', onClose, shade);
  return (
    <>
      <div className={`nb-shade${shadeMove}`} ref={shade} onClick={close} />
      <div className={`nb ui-panel${move}`} ref={box} role="dialog" aria-modal="true" aria-label="수첩">
        <PanelHeader title="수첩" icon="notebook" closeLabel="수첩 닫기" closeClassName="nb-close" onClose={close} />
        <div className="nb-tabs ui-tabs" ref={tabsRef} role="tablist" aria-label="수첩 칸">
          {NOTE_TABS.map((k) => (
            <button
              key={k}
              type="button"
              className="nb-tab"
              role="tab"
              aria-selected={tab === k}
              onClick={() => k !== tab && pickTab(k)}
            >
              <span>{tabLabel(k)}</span>
              {k === 'diary' && tab !== 'diary' && fresh && <i className="new" aria-label="새 일기" />}
            </button>
          ))}
        </div>
        <div className="nb-page" ref={page}>
          <section key={`${tab}-${flip}`} className={`nb-sec${tab === 'diary' ? ' nb-diary' : ''}${flip ? ' flip' : ''}`} role="tabpanel" aria-label={tabLabel(tab)}>
            {tab === 'home' && <HomePage game={game} t={t} chapterStartCash={chapterStartCash} />}
            {tab === 'goal' && (game.life ? <ChapterGoal game={game} t={t} onAdvance={onChapterAdvance} /> : <GoalPage game={game} t={t} />)}
            {tab === 'diary' && <DiaryPage game={game} t={t} />}
            {tab === 'dex' && <DexView game={game} />}
          </section>
        </div>
      </div>
    </>
  );
}

function ChapterGoal({ game, t, onAdvance }: { game: Game; t: GameTime; onAdvance?: () => void }) {
  const life = game.life!;
  const date = game.world.calendar.dateOf(life.deadline.day);
  const total = portfolio(game.account, game.world, t).total;
  const profit = investProfit(game.account, game.world, t).amount;
  const span = life.deadline.day - game.account.startDay + 1;
  const tradingDay = t.day - game.account.startDay + 1;
  const target = Math.ceil(life.startCash / 5);
  const progress = target > 0 ? Math.max(0, Math.min(1, profit / target)) : 0;
  return (
    <>
      <PageHead title={`${life.age}세의 목표`} side={`${tradingDay}/${span}거래일`} />
      <div className="nb-led tight">
        <div className="kv"><span className="t9 ps">총자산</span><span className="t14 big">{won(total)}<small>원</small></span></div>
        <div className="kv"><span className="t9 ps">이번 장 투자 손익</span><span className={`t11 ${amountTone(profit)}`}>{signedWon(profit)}</span></div>
        <div className="kv"><span className="t9 ps">기한</span><span className="t11">{dateLabel(date)} 20:00</span></div>
      </div>
      {target > 0 && (
        <div className="nb-next">
          <span className="t11b">투자 수익 +20%</span>
          <div className="nb-bar" role="img" aria-label={`목표까지 ${Math.round(progress * 100)}%`}><i style={{ width: `${progress * 100}%` }} /></div>
          <div className="kv"><span className="t9 ps">남은 수익</span><span className="t11">{won(Math.ceil(Math.max(0, target - profit)))}원</span></div>
          <button type="button" className="btn main ui-action t11b" disabled={!onAdvance} onClick={onAdvance}>{life.age === 67 ? '마지막 정산' : '다음 나이로'}</button>
        </div>
      )}
    </>
  );
}

function PageHead({ title, side }: { title: string; side: string }) {
  return (
    <div className="nb-ph">
      <h2>{title}</h2>
      <span className="t9 sub">{side}</span>
    </div>
  );
}

// ───────── 가계부: 현금, 이번 달 수입·지출 (시안 notebook.src.html #home) ─────────
// 아직 안 들어온 월급·안 낸 월세는 흐린 글자로 "예정"을 달고 합에는 넣지 않는다. 생활 카드는 그달 합이 +면 수입, −면 지출.

function HomePage({ game, t, chapterStartCash }: { game: Game; t: GameTime; chapterStartCash?: number }) {
  const [expanded, setExpanded] = useState<'income' | 'expense' | null>(null);
  const a = game.account;
  const b = monthBudget(a, game.world.calendar, t);
  const month = Number(b.month.slice(5));
  const assets = chapterStartCash === undefined ? undefined : chapterAssetSummary(a, game.world, t, chapterStartCash);
  const balance = assets?.netWorth ?? a.cash;
  const date = game.world.calendar.dateOf(t.day);
  const costs = livingCosts(a);
  const got = b.salary.received;
  const paid = b.rent.paid;
  const cardIn = b.card.count > 0 && b.card.amount > 0;
  const cardOut = b.card.count > 0 && b.card.amount < 0;
  const lottery = b.lottery.count > 0 && b.lottery.amount > 0;
  const inSum = (got ? b.salary.amount : 0) + (cardIn ? b.card.amount : 0) + (lottery ? b.lottery.amount : 0);
  // 신용 이자는 현금이 아니라 빌린 돈에 붙지만 내 돈이 나가는 것이라 지출에 넣는다
  const interest = b.interest.amount < 0;
  const outSum = (paid ? b.rent.amount : 0) + b.living.amount + (cardOut ? b.card.amount : 0) + (interest ? b.interest.amount : 0);
  const salaryLeft = b.salary.daysLeft === 0 ? '오늘' : `${b.salary.daysLeft}일 남음`;

  return (
    <>
      <PageHead title={assets ? '자산 내역' : `${month}월 가계부`} side={dateLabel(date)} />
      <div className="nb-balance">
        <span className="t9 ps">{assets ? '현재 순자산' : '현재 현금'}</span>
        <strong className={balance < 0 ? 'down' : undefined}>{won(balance)}<small>원</small></strong>
        {assets && <span className="t9 ps nb-asset-cash">현재 현금 {won(a.cash)}원</span>}
      </div>
      {assets && (
        <>
          <section className="nb-chapter-assets" aria-labelledby="nb-chapter-assets-title">
            <h3 id="nb-chapter-assets-title">이번 장</h3>
            <dl>
              <div className="kv">
                <dt>투자 손익</dt>
                <dd className={amountTone(assets.investment)}>{signedWon(assets.investment)}</dd>
              </div>
              <div className="kv">
                <dt>생활 수지</dt>
                <dd className={amountTone(assets.living)}>{signedWon(assets.living)}</dd>
              </div>
            </dl>
          </section>
          <h3 className="nb-asset-month">{month}월 수입·지출</h3>
        </>
      )}
      <div className="nb-budget-totals" aria-label="이번 달 수입과 지출" role="group">
        {([
          ['income', '이번 달 수입', inSum],
          ['expense', '이번 달 지출', outSum],
        ] as const).map(([key, label, amount]) => (
          <button
            key={key}
            type="button"
            className="nb-budget-total"
            aria-expanded={expanded === key}
            aria-controls={`nb-${key}`}
            onClick={() => setExpanded(expanded === key ? null : key)}
          >
            <span className="nb-budget-label t9">{label} <Icon name="chevron-down" size={18} /></span>
            <strong className={amountTone(amount)}>{signedWon(amount)}</strong>
          </button>
        ))}
      </div>
      <div id="nb-income" className="nb-budget-details" hidden={expanded !== 'income'}>
        {!a.retired && <Ledger
          name="월급"
          amount={got ? b.salary.amount : MONEY.salary}
          soon={!got}
          left={got ? '매달 25일' : `매달 25일 · ${salaryLeft}`}
          right={got ? undefined : '예정'}
        />}
        {cardIn && <Ledger name="생활 카드" amount={b.card.amount} left={`${b.card.count}번`} />}
        {lottery && <Ledger name="복권" amount={b.lottery.amount} left={`${b.lottery.count}번 당첨`} />}
      </div>
      <div id="nb-expense" className="nb-budget-details" hidden={expanded !== 'expense'}>
        <Ledger name="월세" amount={paid ? b.rent.amount : -costs.rent} soon={!paid} left="매달 1일" right={paid ? undefined : b.rent.nextMonth ? '다음 달부터' : '예정'} />
        <Ledger name="생활비" amount={b.living.amount} left={`하루 ${won(costs.livingPerDay)}원 · ${b.living.days}일`} />
        {cardOut && <Ledger name="생활 카드" amount={b.card.amount} left={`${b.card.count}번`} />}
        {interest && <Ledger name="신용 이자" amount={b.interest.amount} left={`빌린 돈에 붙음 · ${b.interest.days}일`} />}
      </div>
    </>
  );
}

/** 장부 한 줄: 이름과 금액, 아랫줄 왼쪽 설명(줄이 하나뿐이면 왼쪽에), 오른쪽 "예정" 같은 딱지. soon이면 아직 오지 않은 돈이라 흐리게 */
function Ledger({ name, amount, left, right, soon }: { name: string; amount: number; left: string; right?: string; soon?: boolean }) {
  return (
    <div className={`nb-led${soon ? ' soon' : ''}`}>
      <div className="kv">
        <span className="t11">{name}</span>
        <span className={`t11 ${soon ? 'sub' : amountTone(amount)}`}>{signedWon(amount)}</span>
      </div>
      <div className="kv">
        <span className="t9 ps">{left}</span>
        {right && <span className="t9 ps">{right}</span>}
      </div>
    </div>
  );
}

// ───────── 목표: 총자산, 누적 수익, 다음 목표까지, 지난 목표 (시안 notebook.src.html #goal) ─────────

function GoalPage({ game, t }: { game: Game; t: GameTime }) {
  const a = game.account;
  const total = portfolio(a, game.world, t).total;
  // 누적 수익은 투자로 번 돈만(평가 손익 + 판 손익). 월급·생활비가 섞인 "총자산 − 처음 현금"이 아니다(메인 결정 2026-11-15)
  const gain = investProfit(a, game.world, t);
  const g = Math.round(gain.amount);
  const steps = [...MILESTONES].sort((x, y) => x.at - y.at);
  const forks = a.forks ?? [];
  const passed = (id: string) => forks.find((f) => f.id === id && !f.pending);
  const next = steps.find((m) => !passed(m.id));
  const fill = next ? Math.round(Math.max(0, Math.min(1, total / next.at)) * 16) / 16 : 1;
  // 지난 목표: 고른 갈림길, 최신이 위
  const done = forks
    .filter((f) => !f.pending && f.choice)
    .sort((x, y) => y.day - x.day)
    .map((f) => ({ f, m: steps.find((s) => s.id === f.id) }))
    .filter((x) => x.m);

  return (
    <>
      <PageHead title="목표" side={dateLabel(game.world.calendar.dateOf(t.day))} />
      <div className="nb-led tight">
        <div className="kv">
          <span className="t9 ps">총자산</span>
          <span className="t14 big">
            {won(total)}
            <small>원</small>
          </span>
        </div>
        <div className="kv">
          <span className="t9 ps">누적 수익</span>
          <span className={`t11 ${amountTone(g)}`}>{signedWon(g)}</span>
        </div>
        <div className="kv">
          <span />
          <span className={`t9 ${amountTone(g)}`}>{pct(gain.rate)}</span>
        </div>
      </div>
      <span className="t9 nb-lab">다음 목표</span>
      <div className="nb-next">
        <span className="t14">{next ? next.name : '?'}</span>
        {next && (
          <>
            <div className="nb-bar" role="img" aria-label={`${next.name}까지 ${Math.round(fill * 100)}%`}>
              <i style={{ width: `${fill * 100}%` }} />
            </div>
            <div className="kv">
              <span className="t9 ps">남은 금액</span>
              <span className="t11">{won(Math.max(0, next.at - total))}원</span>
            </div>
            <div className="kv nb-then">
              <span className="t9 pd">그다음</span>
              <span role="img" aria-label="아직 모름">
                <Stamp kind="q" color="#b5bfd2" />
              </span>
            </div>
          </>
        )}
      </div>
      <span className="t9 nb-lab">지난 목표</span>
      <ul className="nb-steps">
        {done.map(({ f, m }) => (
          <StepRow key={f.id} name={m!.name} note={f.choice === 'yes' ? m!.yes.label : m!.no.label} date={game.world.calendar.dateOf(f.day)} />
        ))}
        <StepRow name="시작" note="원룸, 지하철 출근" date={game.world.calendar.dateOf(a.startDay)} />
      </ul>
    </>
  );
}

function StepRow({ name, note, date }: { name: string; note: string; date: string }) {
  return (
    <li className="done">
      <i className="mk" />
      <span className="c">
        <span className="kv">
          <span className="t11">{name}</span>
          <span className="t9 ps">{dateLabel(date)}</span>
        </span>
        <span className="t9 ps">{note}</span>
      </span>
    </li>
  );
}

// ───────── 일기: 지난 결산 7일 (최신이 위), 날마다 얼굴·날짜·손익·보내기 단추·오늘의 한 줄(공책 줄 위에) ─────────

const FACE = {
  up: ['............', '...cc.cc....', '..ccccccc...', '..cccccccc..', '..ccccccccc.', '..c.c..c.c..', '..cccccccc..', '..c.c..c.c..', '...c.cc.c...', '...cccccc...', '............', '............'],
  down: ['............', '...cc.cc....', '..ccccccc...', '..cccccccc..', '..ccccccccc.', '..c.c..c.c..', '..cccccccc..', '..c....w.c..', '...c.ccwc...', '...cccccc...', '............', '............'],
  flat: ['............', '...cc.cc....', '..ccccccc...', '..cccccccc..', '..ccccccccc.', '..c.c..c.c..', '..cccccccc..', '..c......c..', '...c.cc.c...', '...cccccc...', '............', '............'],
};
const FACE_INK = { up: '#ff9298', down: '#96baff', flat: '#b5bfd2' };

/** 손익이 ±1만 원을 넘으면 웃는/우는 얼굴 */
function Face({ pnl }: { pnl: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const k = pnl > 10_000 ? 'up' : pnl < -10_000 ? 'down' : 'flat';
  useLayoutEffect(() => paintRows(ref.current!, FACE[k], { c: FACE_INK[k], w: '#83b8ff' }), [k]);
  return <canvas ref={ref} width={12} height={12} aria-hidden="true" />;
}

function DiaryPage({ game, t }: { game: Game; t: GameTime }) {
  const past = game.account.days.slice(-7).reverse();
  const today = game.world.calendar.dateOf(t.day);
  const todayFollowUp = t.minute >= TIME.preOpen && past[0]?.day !== t.day ? lifeFollowUp(game.account, t.day) : undefined;
  return (
    <>
      <PageHead title="일기" side="지난 결산 7일" />
      {todayFollowUp && (
        <article className="nb-entry">
          <div className="dh"><span className="t9 today">오늘 · 생활</span></div>
          <p className="dline nb-life-follow-up">{todayFollowUp}</p>
        </article>
      )}
      {past.length === 0 && !todayFollowUp && <div className="t9 nb-empty">결산 없음</div>}
      {past.map((d, i) => {
        const isToday = i === 0 && d.date === today;
        return (
          <article key={d.day} className="nb-entry">
            <div className="dh">
              <Face pnl={d.pnl} />
              <span className="d">{isToday ? <span className="t9 today px6">오늘</span> : <span className="t9 ps">{dateLabel(d.date)}</span>}</span>
              <strong className={`nb-day-pnl ${amountTone(Math.round(d.pnl))}`}>{signedWon(d.pnl)}</strong>
            </div>
            <p className="dline">{d.line}</p>
            {d.lifeFollowUp && <p className="dline nb-life-follow-up">{d.lifeFollowUp}</p>}
          </article>
        );
      })}
    </>
  );
}
