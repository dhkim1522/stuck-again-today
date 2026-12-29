// 생애 수첩에는 자산 내역을 보여 준다. 기존 수첩에서는 보던 칸과 일기 열람 상태를 기억한다.

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { MILESTONES } from '../data/milestones.ts';
import { EARLY_RETIREMENT_COPY } from '../data/stories/earlyRetirement.ts';
import { epochDayToDate } from '../engine/calendar.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { investProfit, lifeFollowUp, livingCosts, portfolio, type Portfolio } from '../engine/player.ts';
import { recoveryStatus } from '../engine/recovery.ts';
import { Icon, paintRows } from './art.tsx';
import { essentialBudget, monthBudget, retirementBudget } from './budget.ts';
import { upcomingSalary } from './earlyRetirement.ts';
import { DexView, Stamp } from './DexView.tsx';
import { dateLabel, pct, roughWon, signedWon, won } from './format.ts';
import type { Game } from './game.ts';
import { rentAndPreviousChoice } from './lifeContinuity.ts';
import { holdingEvaluation, stockOf } from './market.ts';
import { useCloser, useLeave } from './motion.ts';
import { useDragClose } from './drag.ts';
import { hasNewDiary, NOTE_TABS, seeNoteTab, type NoteTab } from './note.ts';
import { EssentialBudget, essentialBudgetName, RetirementBudget } from './RecoveryBudget.tsx';
import { SummaryDetails } from './SummaryDetails.tsx';
import { DisclosureButton, IconButton, Panel, PanelHeader, TabBar, TabButton } from './UiChrome.tsx';
import './notebook.css';
import './recoveryBudget.css';
import './lifeContinuity.css';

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
    <IconButton icon="notebook" iconSize={24} placement="hud" label={fresh ? '수첩, 새 일기 있음' : '수첩'} aria-pressed={pressed} onClick={onPress}>
      {fresh && <i className="new" aria-hidden="true" />}
    </IconButton>
  );
}

export function Notebook({
  game,
  t,
  tab,
  enter,
  swap = false,
  closer,
  onTab,
  onClose,
}: {
  game: Game;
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
}) {
  const chapter = game.life !== undefined;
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
  // 생애 수첩은 머리글을, 기존 수첩은 칸 딱지 줄을 잡고 아래로 끌어 닫는다.
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  useDragClose(handle, box, 'drop', onClose, shade);
  const header = <PanelHeader title="수첩" icon="notebook" closeLabel="수첩 닫기" closeClassName="nb-close" onClose={close} />;
  return (
    <>
      <div className={`nb-shade${shadeMove}`} ref={shade} onClick={close} />
      <Panel className={`nb${move}`} ref={box} role="dialog" aria-modal="true" aria-label="수첩">
        {chapter ? <div className="nb-grab" ref={handle}>{header}</div> : header}
        {!chapter && <TabBar className="nb-tabs" ref={handle} aria-label="수첩 칸">
          {NOTE_TABS.map((k) => (
            <TabButton
              key={k}
              className="nb-tab"
              selected={tab === k}
              onClick={() => k !== tab && pickTab(k)}
            >
              <span>{TAB[k]}</span>
              {k === 'diary' && tab !== 'diary' && fresh && <i className="new" aria-label="새 일기" />}
            </TabButton>
          ))}
        </TabBar>}
        <div className="nb-page" ref={page}>
          {chapter ? <div className="nb-sec"><NotebookSummary game={game} t={t} chapter /></div> : (
            <section key={`${tab}-${flip}`} className={`nb-sec${tab === 'diary' ? ' nb-diary' : ''}${flip ? ' flip' : ''}`} role="tabpanel" aria-label={TAB[tab]}>
              {tab === 'home' && <NotebookSummary game={game} t={t} />}
              {tab === 'goal' && <GoalPage game={game} t={t} />}
              {tab === 'diary' && <DiaryPage game={game} t={t} />}
              {tab === 'dex' && <DexView game={game} />}
            </section>
          )}
        </div>
      </Panel>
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
// 예정 항목은 합계에서 뺀다. 2.0 자산 탭은 「이번 달」을 펼쳐야 수입·지출 내역이 보이고, 지출에는 실제로 나간 금액만 쓴다.

type BudgetTab = 'income' | 'expense';


function AssetMix({ assets }: { assets: Portfolio }) {
  const { cash, stocks, debt } = assets;
  const gross = cash + stocks;
  const showRatio = cash >= 0 && gross > 0;
  const share = showRatio ? cash / gross * 100 : 0;
  return <div className="asset-mix">
    {showRatio && <>
      {debt > 0 && <span className="sub">빚을 빼기 전 비율</span>}
      <div className="asset-track" aria-hidden="true"><div style={{ width: share + '%' }} /></div>
    </>}
    <dl className="asset-amounts">
      <div>
        <dt>현금{showRatio && ` ${Math.round(share)}%`}</dt>
        <dd className={cash < 0 ? 'warn-t' : undefined}>{won(cash)}원</dd>
      </div>
      <div>
        <dt>주식{showRatio && ` ${100 - Math.round(share)}%`}</dt>
        <dd>{won(stocks)}원</dd>
      </div>
    </dl>
    {debt > 0 && <span className="warn-t">신용 빌린 돈 {won(debt)}원</span>}
  </div>;
}

export function NotebookSummary({ game, t, chapter = false }: { game: Game; t: GameTime; chapter?: boolean }) {
  const [selected, setSelected] = useState<BudgetTab | null>(null);
  const a = game.account;
  const b = monthBudget(a, game.world.calendar, t);
  const month = Number(b.month.slice(5));
  const assets = chapter ? portfolio(a, game.world, t) : null;
  const balance = assets?.total ?? a.cash;
  const recovery = chapter && game.life && a.recovery ? recoveryStatus(a, game.world, t) : null;
  const forecast = recovery && game.life ? essentialBudget(a, game.world.calendar, t, game.life.deadline) : null;
  const costs = livingCosts(a);
  const got = b.salary.received;
  const calendar = game.world.calendar;
  const payday = calendar.indexOf(epochDayToDate(calendar.epochDayOf(t.day) + b.salary.daysLeft));
  const expectedSalary = (!game.life || payday <= game.life.deadline.day) ? upcomingSalary(a, calendar, payday) : 0;
  const paid = b.rent.paid;
  const rent = chapter && paid ? rentAndPreviousChoice(game, t, b.month) : undefined;
  const previous = rent?.previous;
  const incomeCard = chapter ? b.card.income : b.card;
  const expenseCard = chapter ? b.card.expense : b.card;
  const cardIn = incomeCard.amount > 0;
  const cardOut = expenseCard.amount < 0;
  const lottery = b.lottery.count > 0 && b.lottery.amount > 0;
  const inSum = (got ? b.salary.amount : 0) + (cardIn ? incomeCard.amount : 0) + (lottery ? b.lottery.amount : 0)
    + b.race.income + b.designatedDrive.amount + b.shopShift.amount + b.severance.amount + b.bonus.amount;
  // 기존 수첩에서는 빌린 돈에 붙는 신용 이자도 지출로 보여 준다.
  const interest = !chapter && b.interest.amount < 0;
  const outSum = (paid ? b.rent.amount : 0) + b.living.amount + (cardOut ? expenseCard.amount : 0) + (interest ? b.interest.amount : 0) + b.race.expense
    + b.wardrobePurchases.reduce((sum, purchase) => sum + purchase.amount, 0);
  const totals = [
    ['income', '이번 달 수입', inSum],
    ['expense', '이번 달 지출', outSum],
  ] as const;
  const salaryLeft = b.salary.daysLeft === 0 ? '오늘' : `${b.salary.daysLeft}일 남음`;

  const ledger = <>
    <div className="nb-budget-details" id={chapter ? undefined : 'nb-income'} hidden={!chapter && selected !== 'income'}>
      {chapter && <div className="summary-values"><strong>수입</strong><span>{won(inSum)}원</span></div>}
      {(got || expectedSalary > 0) && <Ledger
        name="월급"
        amount={got ? b.salary.amount : expectedSalary}
        soon={!got}
        left={got ? '매달 25일' : `매달 25일 · ${salaryLeft}`}
        right={got ? undefined : '예정'}
      />}
      {b.bonus.date && b.bonus.amount > 0 && <Ledger name={EARLY_RETIREMENT_COPY.bonusLabel} amount={b.bonus.amount} left={dateLabel(b.bonus.date)} />}
      {b.severance.date && b.severance.amount > 0 &&
        <Ledger name={EARLY_RETIREMENT_COPY.severanceLabel} amount={b.severance.amount} left={dateLabel(b.severance.date)} />}
      {cardIn && <Ledger name="생활 카드" amount={incomeCard.amount} left={`${incomeCard.count}번`} />}
      {lottery && <Ledger name="복권" amount={b.lottery.amount} left={`${b.lottery.count}번 당첨`} />}
      {b.race.income > 0 && <Ledger name="경마 수익" amount={b.race.income} left={`${b.race.wins}번 적중`} />}
      {b.designatedDrive.count > 0 && <Ledger name={DESIGNATED_DRIVER.label} amount={b.designatedDrive.amount} left={`${b.designatedDrive.count}건`} />}
      {b.shopShift.count > 0 && <Ledger name="가게 마감" amount={b.shopShift.amount} left={`${b.shopShift.count}번 완료`} />}
      {chapter && !expectedSalary && !inSum && <div className="nb-empty">수입 내역 없음</div>}
    </div>
    <div className="nb-budget-details" id={chapter ? undefined : 'nb-expense'} hidden={!chapter && selected !== 'expense'}>
      {chapter && <div className="summary-values"><strong>지출</strong><span>{won(Math.abs(outSum))}원</span></div>}
      {(paid || !chapter) && <Ledger name="월세" amount={paid ? b.rent.amount : -costs.rent} soon={!paid}
        left={rent ? `${dateLabel(rent.date)} · 납부` : '매달 1일'} right={paid ? undefined : b.rent.nextMonth ? '다음 달부터' : '예정'} />}
      {previous && <aside className="life-continuity-result nb-previous-choice" aria-label="월세 전 생활 기록">
        <span className="t9 sub"><time dateTime={previous.date}>{dateLabel(previous.date)}</time> · 소개팅 이야기</span>
        <strong>{previous.title}</strong>
        {previous.amount !== undefined && <p className="t9 sub">
          {previous.amount < 0 ? `찻값 ${won(-previous.amount)}원 지출` : '지출 없음'}
        </p>}
      </aside>}
      {(b.living.amount < 0 || !chapter) && <Ledger name="생활비" amount={b.living.amount}
        left={`하루 ${won(costs.livingPerDay)}원 · ${b.living.days}일`}
        right={b.living.saved ? `${won(b.living.saved)}원 절약` : undefined} />}
      {cardOut && <Ledger name="생활 카드" amount={expenseCard.amount} left={`${expenseCard.count}번`} />}
      {interest && <Ledger name="신용 이자" amount={b.interest.amount} left={`빌린 돈에 붙음 · ${b.interest.days}일`} />}
      {b.race.expense < 0 && <Ledger name="경마 손실" amount={b.race.expense} left={`${b.race.losses}번 낙첨`} />}
      {b.race.watches > 0 && <Ledger name="경마 관전" amount={0} left={`${b.race.watches}번 관전`} />}
      {b.wardrobePurchases.map(purchase => (
        <Ledger key={purchase.item} name={purchase.label} amount={purchase.amount} left={dateLabel(purchase.date)} />
      ))}
      {chapter && !paid && b.living.amount === 0 && !cardOut && !b.race.losses && !b.race.watches &&
        !b.wardrobePurchases.length && <div className="nb-empty">지출 내역 없음</div>}
    </div>
    {recovery && b.recoveryAdjustment.count > 0 && <section className="nb-budget-adjustment" aria-label="이번 달 채무 조정">
      <h3>이번 달 채무 조정</h3>
      <Ledger name="조정액" amount={b.recoveryAdjustment.amount} left="파산 정리에서 줄어든 채무" />
    </section>}
  </>;

  if (assets) {
    const principal = Math.round(assets.stocks - holdingEvaluation(assets).pnl);
    const pnl = Math.round(assets.stocks) - principal;
    const net = inSum + outSum;
    const retirement = recovery && game.life?.age === 55 ? retirementBudget(a, assets) : null;
    return <div className="calm-assets">
      <div className="nb-balance">
        <span className="sub">총자산</span>
        <strong>{won(balance)}<small>원</small></strong>
        <AssetMix assets={assets} />
      </div>
      {recovery && (recovery.unpaid > 0 || recovery.phase === 'grace' || recovery.phase === 'repaying') && (
        <section className="nb-recovery-status" aria-label="납부 상태">
          <h2>{recovery.phase === 'grace' ? '지급 유예 중' : recovery.phase === 'repaying' ? '상환 중' : '현금 부족'}</h2>
          <dl>
            <dt>{recovery.phase === 'repaying' ? '남은 채무' : '생활비 미납'}</dt><dd>{won(recovery.unpaid)}원</dd>
            {recovery.remaining !== null && <><dt>남은 결산 기회</dt><dd>{recovery.remaining}회</dd></>}
          </dl>
          {recovery.phase === 'repaying' ? <p>{recovery.unpaid ? '입금액은 남은 채무에 먼저 쓰여요.' : '미납 없는 결산 뒤에 다시 매수할 수 있어요.'}</p>
            : assets.stocks > 0 && <p>보유 종목은 장이 열리면 팔 수 있어요.</p>}
        </section>
      )}
      {/* 보유 종목이 없으면 위 비율 막대의 주식 0원이 같은 말이라 접는 칸을 두지 않는다 */}
      {assets.holdings.length > 0 && <SummaryDetails label="주식" summary={<span className={amountTone(pnl)}>평가 손익 {signedWon(pnl)}</span>}>
        <div className="summary-values"><span>매수 금액</span><span>{won(principal)}원</span></div>
        <div className="summary-values"><strong>보유 종목</strong><strong>평가 손익</strong></div>
        {assets.holdings.map(holding => (
          <div key={holding.stock} className="summary-values">
            <span>{stockOf(holding.stock).name}</span>
            <span className={amountTone(Math.round(holding.pnl))}>{signedWon(holding.pnl)}</span>
          </div>
        ))}
      </SummaryDetails>}
      <SummaryDetails label="이번 달" summary={!inSum && !outSum ? '수입·지출 없음' : net < 0 ? (inSum ? `${won(-net)}원 더 씀` : `${won(-net)}원 씀`) : `${won(net)}원 남음`}>
        <strong>{month}월 수입·지출</strong>
        {ledger}
      </SummaryDetails>
      {retirement && <SummaryDetails label="은퇴 준비" summary={<span className={retirement.balance < 0 ? 'warn-t' : undefined}>
        {roughWon(retirement.balance)} {retirement.balance < 0 ? '부족' : '여유'}
      </span>}>
        <RetirementBudget budget={retirement} source={assets} heading={false} />
      </SummaryDetails>}
      {forecast && forecast.days > 0 && <SummaryDetails label={essentialBudgetName(forecast.days)}
        summary={forecast.shortfall > 0 ? <span className="warn-t">현금 {won(forecast.shortfall)}원 부족 예상</span> : '부족 없음'}>
        <EssentialBudget budget={forecast} heading={false} />
      </SummaryDetails>}
    </div>;
  }

  return (
    <>
      <PageHead title={`${month}월 가계부`} side={dateLabel(game.world.calendar.dateOf(t.day))} />
      <div className="nb-balance">
        <span className="t9 ps">현재 현금</span>
        <strong className={balance < 0 ? 'down' : undefined}>{won(balance)}<small>원</small></strong>
      </div>
      <div className="nb-budget-totals" aria-label="이번 달 수입과 지출" role="group">
        {totals.map(([key, label, amount]) => (
          <DisclosureButton key={key} className="nb-budget-total"
            expanded={selected === key} aria-controls={`nb-${key}`}
            onClick={() => setSelected(selected === key ? null : key)}>
            <span className="nb-budget-label t9">{label}<Icon name="chevron-down" size={18} /></span>
            <strong className={`nb-budget-amount ${amountTone(amount)}`}>{signedWon(amount)}</strong>
          </DisclosureButton>
        ))}
      </div>
      {ledger}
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
