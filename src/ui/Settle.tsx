// 20시 결산 모달. 시안: docs/pixel/daily.src.html
// 투자 손익과 생활 지출, 반대매매, 오늘의 한 줄과 판단, 총자산, 보유 종목 등락, 오늘 있었던 일.
// 닫으면 장면에 잠자기 버튼이 생긴다(UI_RULES "장면 위 표시").

import { EARLY_RETIREMENT_COPY } from '../data/stories/earlyRetirement.ts';
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DELISTING_LEDGER_LABEL } from '../data/delistingCopy.ts';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import { COWORKER_DINNER_ID, COWORKER_DINNER_SETTLEMENT } from '../data/lifeCards.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { LUNCH_BET_CARD } from '../data/stories/lunchBet.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import type { DayRecord } from '../engine/player.ts';
import { chapterEdition } from '../edition.ts';
import { Icon, Logo } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { AnnouncementPending } from './CompanyAnnouncement.tsx';
import { keepTabInside } from './dialogFocus.ts';
import { dateLabel, newsTag, pct, signedWon, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { nearbyRent, teaResultAtClose } from './lifeContinuity.ts';
import { daySells, stockOf } from './market.ts';
import { holdingsDayChange } from './settlementHoldings.ts';
import { newsAt, newsInTimeOrder, settlementNews } from './settlementNews.ts';
import { useLeave } from './motion.ts';
import { drawStatementIcon } from './shareCard.ts';
import { scheduledAnnouncements } from './scheduledCompanyNews.ts';
import { dayCalls } from './calls.ts';
import { ratioText } from './credit.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { RecoverySettlement, recoverySettlementNotice } from './RecoverySettlement.tsx';
import { ActionButton, ActionRow, Panel, PanelHeader, StatusBadge } from './UiChrome.tsx';
import { SummaryDetails } from './SummaryDetails.tsx';
import './lifeContinuity.css';

/** 고르지 않고 확인만 하는 생활 카드 */
const confirmOnlyCard = (id: string | undefined) => {
  const card = id === undefined ? undefined : lifeCardById(id);
  return !!card && !card.choices;
};

/** 공유 카드와 같은 결산 영수증 */
function StatementIcon({ bad }: { bad: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 22, 20);
    drawStatementIcon(g, bad, 0, 0, 1);
  }, [bad]);
  return <canvas ref={ref} width={22} height={20} aria-hidden="true" />;
}

const LIFE_TAG = { background: '#346a58', color: 'var(--ink)' };
/** 신용 딱지: 마이너스 통장·등락 색과 겹치지 않게 어두운 판에 노란 글자 */
const CREDIT_TAG = { background: 'var(--line)', color: 'var(--sun)' };

export function SettleModal({ game, t, rec, covered, onReview, onClose }: {
  game: Game; t: GameTime; rec: DayRecord; covered: boolean;
  onReview?: () => Promise<'dismiss' | 'showResult' | 'retry'>;
  onClose: () => void;
}) {
  const held = new Set(rec.holdings.map((h) => h.stock));
  const livingResult = chapterEdition ? teaResultAtClose(game, rec.day) : undefined;
  const rent = livingResult ? nearbyRent(game, rec.day) : undefined;
  const waiting = game.life ? scheduledAnnouncements(game.world, game.seen, t, {
    following: [...held, ...game.account.watch],
  }).filter(({ result }) => !result) : [];

  // 오늘 있었던 일: 신용 이자, 가진 종목 소식과 시장 전체 소식, 생활 카드, 월급·월세. 많으면 넷까지
  const events: { tag: string; kind: 'rumor' | 'off' | 'life' | 'credit'; text: string; cost?: number; costMinute?: number; at?: number; pinned?: boolean }[] = [];
  if (rec.credit?.interest) events.push({ tag: '신용', kind: 'credit', text: `이자 -${won(rec.credit.interest)}원` });
  // 첫날 아침(게임을 시작한 07:00)에 빠진 월세 등은 시작 전 일이라 줄에 넣지 않는다 (처음 보는 현금이 이미 그 뒤의 돈)
  const isFirstDay = rec.day === game.account.startDay;
  // 기사: 오늘 것과, 지난 결산 뒤 밤사이·쉬는 날 나온 가진 종목 기사 (settlementNews.ts)
  for (const item of rec.day === t.day ? settlementNews(game.world, t, rec.date, held, !isFirstDay) : []) {
    events.push({ tag: item.tag, kind: item.tag === '소문' ? 'rumor' : 'off', text: item.title, at: newsAt(item) });
  }
  const todayLedger = game.account.ledger.filter(e => e.day === rec.day);
  let livingExpenses = 0;
  let includesClosedDays = false;
  for (const e of todayLedger) {
    if (e.minute > TIME.afterClose) continue;
    // 20시 정각에는 자동 카드와 점심 내기 커피값부터 결산하고, 플레이어가 누른 선택은 결산 뒤에 처리한다.
    if (chapterEdition && e.minute === TIME.afterClose &&
        e.kind !== 'salary' && !(e.kind === 'card' && (e.card === LUNCH_BET_CARD || confirmOnlyCard(e.card)))) continue;
    const wardrobePurchase = chapterEdition && e.kind === 'wardrobePurchase';
    if (isFirstDay && e.minute <= MONEY.morningMinute && !wardrobePurchase) continue;
    if (e.kind === 'salary' || e.kind === 'severance' || e.kind === 'bonus') {
      const amount = `${won(e.amount)}원`;
      const text = e.kind === 'severance' ? EARLY_RETIREMENT_COPY.severance(amount)
        : e.kind === 'bonus' ? EARLY_RETIREMENT_COPY.bonus(amount) : `월급 +${amount}`;
      const entry = { tag: '생활', kind: 'life' as const, text, pinned: true };
      if (chapterEdition) events.unshift(entry);
      else events.push(entry);
    }
    if (e.kind === 'rent') events.push({ tag: '생활', kind: 'life', text: `월세 -${won(-e.amount)}원` });
    if (e.amount < 0 && (e.kind === 'living' || e.kind === 'rent' || e.kind === 'card' || e.kind === 'fork' || wardrobePurchase)) {
      livingExpenses += e.amount;
      if (e.kind === 'living' && Number.parseInt(e.note ?? '', 10) > 1) includesClosedDays = true;
    }
  }
  for (const c of game.account.cards.filter((x) => (x.chosenDay ?? x.day) === rec.day)) {
    if (chapterEdition && isFirstDay && c.card === COWORKER_DINNER_ID) {
      if (c.pending || c.missed || (c.choice !== 0 && c.choice !== 1)) continue;
      const payment = c.choice === 0
        ? todayLedger.find(e => e.kind === 'card' && e.card === c.card && e.amount < 0)
        : undefined;
      // 첫날에 직접 고른 저녁은 다른 소식으로 줄이 줄어도 보인다.
      events.unshift({
        tag: '생활', kind: 'life', pinned: true, text: COWORKER_DINNER_SETTLEMENT[c.choice], cost: payment?.amount,
        costMinute: payment && payment.minute >= TIME.afterClose ? payment.minute : undefined,
      });
      continue;
    }
    const card = lifeCardById(c.card);
    if (card) events.push({ tag: '생활', kind: 'life', text: card.title.replaceAll('{stock}', c.stock ? stockOf(c.stock).name : '') });
  }

  // 오늘 매도한 종목과 판 손익 (아침에 팔아 크게 잃은 것도 결산에 보이게). 판 것이 있으면 가진 종목 줄을 줄여 화면에 들어가게
  const forced = daySells(game.account, rec.day, true);
  const delistings = todayLedger.flatMap(e => e.kind === 'delisting' && e.minute <= TIME.afterClose && e.stock && e.qty
    ? [{ stock: e.stock, qty: e.qty, pnl: e.pnl }] : []);
  const forcedResults = [
    { label: '반대매매', rows: forced },
    { label: DELISTING_LEDGER_LABEL, rows: delistings },
  ];
  const sales = daySells(game.account, rec.day, false);
  const sold = chapterEdition ? sales : sales.slice(0, 3);
  // 오늘의 판단 (판단 카드): 많아야 셋. 신용 줄(빌린 돈·담보 비율)이 있으면 한 줄 더. 그만큼 가진 종목·있었던 일 줄을 줄여 화면에 들어가게
  const calls = dayCalls(game, rec.day);
  const firstRumor = calls.find((c) => c.firstRumor);
  // 첫 소문 이후의 판단 수익률과 종목의 하루 등락률은 기준 시점이 다르다.
  const holdings = rec.holdings.filter(h => chapterEdition || h.stock !== firstRumor?.stock)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const combinedChange = chapterEdition ? holdingsDayChange(rec.holdings) : undefined;
  // 옛 저장에서 손익이 빠진 거래를 0원으로 더해 합계를 과장하지 않는다.
  const realized = sold.reduce<number | undefined>((sum, sale) =>
    sum == null || sale.pnl == null ? undefined : sum + sale.pnl, 0);
  const noHoldings = !firstRumor && rec.holdings.length === 0 && sold.length === 0 && forcedResults.every(({ rows }) => rows.length === 0);
  const creditRows = rec.credit && rec.credit.debt > 0 ? 1 : 0;
  const visibleHoldings = chapterEdition ? holdings : holdings.slice(0, Math.max(1, 4 - sold.length - calls.length - creditRows));
  const eventRows = Math.max(1, (sold.length ? 3 : 4) - calls.length - creditRows);

  const [leaving, close] = useLeave(onClose, rec);
  const notice = useMemo(() => recoverySettlementNotice(game, t, rec), [game, game.account, t, rec]);
  const reviewingRef = useRef(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewFailed, setReviewFailed] = useState(false);
  const beforeReview = useRef(notice);
  const layer = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const [hasMore, setHasMore] = useState(false);
  const titleId = useId();
  const active = chapterEdition && !covered;
  const displayedNotice = reviewing ? beforeReview.current : notice;
  const showingBankruptcyResult = displayedNotice?.phase === 'bankrupt';
  const settlementLine = displayedNotice ? displayedNotice.line : rec.line;
  const requestClose = async () => {
    if (leaving || reviewingRef.current) return;
    if (!onReview) return close();
    reviewingRef.current = true;
    beforeReview.current = notice;
    setReviewing(true);
    setReviewFailed(false);
    try {
      const outcome = await onReview();
      if (outcome === 'showResult') body.current?.scrollTo({ top: 0 });
      else if (outcome === 'retry') setReviewFailed(true);
      else close();
    } catch {
      setReviewFailed(true);
    } finally {
      reviewingRef.current = false;
      setReviewing(false);
    }
  };
  useLayoutEffect(() => {
    if (!chapterEdition || !body.current || !end.current) return;
    const observer = new IntersectionObserver(([last]) => {
      if (last) setHasMore(!last.isIntersecting);
    }, {
      root: body.current,
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, []);
  useBackStep(active && !leaving, 5, () => {
    const root = layer.current;
    if (!root || root.closest('[inert]')) return;
    void requestClose();
    if (onReview || reviewingRef.current) return false;
  }, chapterEdition);
  useLayoutEffect(() => {
    if (!active || reviewing) return;
    const result = notice?.phase === 'bankrupt' ? body.current?.querySelector<HTMLElement>('.recovery-settlement h3') : null;
    (leaving ? layer.current : result ?? title.current)?.focus({ preventScroll: true });
  }, [active, leaving, notice?.phase, reviewing]);
  useLayoutEffect(() => {
    if (!active) return;
    const root = layer.current!;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (!leaving) void requestClose();
        return;
      }
      keepTabInside(root, event);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [active, leaving, requestClose]);

  const quote = settlementLine && <div className="say px6">
    <StatementIcon bad={rec.pnl < 0} />
    <span className="tx">
      <span className="t9 sub">오늘의 한 줄</span>
      <span className="t11">{settlementLine}</span>
    </span>
  </div>;
  const pinned = chapterEdition ? events.filter(e => e.pinned) : [];
  const ordinary = newsInTimeOrder(chapterEdition ? events.filter(e => !e.pinned) : events.slice(0, eventRows));
  const firstStory = ordinary.find(e => e.at !== undefined) ?? ordinary[0];
  const eventList = (items: typeof events) => (
    <div className="rows">
      {items.map((e, i) => (
        <div key={i} className="r">
          {chapterEdition ? <StatusBadge label={e.tag} /> : (
            <span className={`tag px6 t9${e.kind === 'life' || e.kind === 'credit' ? '' : newsTag(e.tag)}`} style={e.kind === 'life' ? LIFE_TAG : e.kind === 'credit' ? CREDIT_TAG : undefined}>
              {e.tag}
            </span>
          )}
          <span className="t9 nm">{e.text}</span>
          {e.cost !== undefined && <span className={chapterEdition ? 't9' : 't9 down'}>
            {e.costMinute !== undefined && `${formatMinute(e.costMinute)} · `}{signedWon(e.cost)}
          </span>}
        </div>
      ))}
    </div>
  );

  return (
    <div ref={layer} className={`event-layer settle${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}
      tabIndex={chapterEdition ? -1 : undefined} inert={chapterEdition && covered}>
      <div className="scrim" />
      <Panel className="modal settle-modal console-dialog" role="dialog" aria-modal={chapterEdition || undefined}
        aria-labelledby={chapterEdition ? titleId : undefined} aria-label={chapterEdition ? undefined : '오늘의 결산'} inert={leaving}
        aria-busy={reviewing || undefined}>
        <PanelHeader
          title={chapterEdition ? <span ref={title} id={titleId} role="heading" aria-level={2} tabIndex={-1}>오늘의 결산</span> : '오늘의 결산'}
          icon={chapterEdition ? 'receipt' : 'chart'} closeLabel="결산 닫기" onClose={() => void requestClose()}
        />
        <div ref={body} className="body console-dialog-content" tabIndex={chapterEdition ? 0 : undefined}
          role={chapterEdition ? 'region' : undefined} aria-labelledby={chapterEdition ? titleId : undefined}>
          <div className="top">
            <span className="t9 sub">
              {dateLabel(rec.date)} · {chapterEdition && `${formatMinute(TIME.afterClose)} `}장 마감
            </span>
          </div>
          {displayedNotice && <RecoverySettlement notice={displayedNotice} />}
          {reviewFailed && <p className="t9" role="alert">{RECOVERY_COPY.saveFailed}</p>}
          <div className="pnl">
            <span className="t9 sub settle-pnl-label">{chapterEdition ? '주식 손익' : '투자 손익'}</span>
            <span className={`t14 big ${tone(rec.pnl)}`}>
              {rec.pnl > 0 ? '+' : rec.pnl < 0 ? '-' : ''}
              {won(Math.abs(rec.pnl))}
              <small>원</small>
            </span>
            {/* 전날 총자산이 0 이하면(파산 정리 결산 등) 손익률을 잴 기준이 없어 비율을 숨긴다 */}
            {!firstRumor && rec.before > 0 && <span className={`t11 ${tone(rec.pnl)}`}>{!chapterEdition && '어제보다 '}{pct(rec.pnlRate)}</span>}
          </div>
          {chapterEdition && quote}
          {pinned.length > 0 && <div className="settle-group">
            <span className="t9 sub lab">오늘 있었던 일</span>
            {eventList(pinned)}
          </div>}
          {waiting.map(({ schedule }) => <AnnouncementPending key={schedule.notice.id}
            schedule={schedule} subject={stockOf(schedule.stock).name} />)}
          {forcedResults.map(({ label, rows }) => rows.length > 0 && (
            <section className="box px6" aria-label={label} key={label}>
              <span className="t9 warn-t">{label}</span>
              <div className="rows">
                {rows.map((s) => (
                  <div key={s.stock} className="forced-sale">
                    <span className="t11">{stockOf(s.stock).name}</span>
                    <span className="t9 sub">
                      {won(s.qty)}주{s.pnl != null && <> · 실현 손익 <span className={tone(s.pnl)}>{signedWon(s.pnl)}</span></>}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
          {livingExpenses < 0 && (
            <div className="settle-expense">
              <span className="t9 sub">생활 지출{includesClosedDays && ' (휴장일 포함)'}</span>
              <span className={chapterEdition ? 't11' : 't11 down'}>{signedWon(livingExpenses)}</span>
            </div>
          )}
          {livingResult && (
            <section className="life-continuity" aria-label="오늘의 생활">
              <div className="life-continuity-result">
                <span className="t9 sub">오늘의 생활</span>
                <strong>{livingResult.title}</strong>
                <p className="t9 sub">
                  {livingResult.amount !== undefined && (livingResult.amount < 0
                    ? <>차 {won(-livingResult.amount)}원 지출</> : '지출 없음')}
                  {livingResult.amount !== undefined && livingResult.minutes > 0 && ' · '}
                  <ChoiceDuration minutes={livingResult.minutes} />
                </p>
              </div>
              {rent && <p className="t9 sub life-continuity-rent">
                <time dateTime={rent.date}>{dateLabel(rent.date)}</time> · 월세 {won(rent.amount)}원 예정
              </p>}
            </section>
          )}
          {!chapterEdition && quote}
          {calls.length > 0 && (
            <div className="settle-group">
              <span className="t9 sub lab">오늘의 판단</span>
              <div className="rows">
                {calls.map((c) => c.firstRumor ? (
                  <div key={c.stock} className="r first-judgment">
                    <Logo stock={stockOf(c.stock)} size={24} />
                    <span className="t9 nm">{stockOf(c.stock).name}</span>
                    <span className="t9 judgment-result">
                      {c.label} <strong className={`judgment-rate ${tone(c.rate)}`}>{pct(c.rate)}</strong>
                    </span>
                  </div>
                ) : (
                  <div key={`${c.stock}:${c.label}`} className="r call">
                    <Logo stock={stockOf(c.stock)} size={28} />
                    <span className="nm">
                      <span className="t11">{stockOf(c.stock).name}</span>
                      <span className="t9 sub">
                        {c.label} →{c.after ? ' 그 뒤' : ''}
                      </span>
                    </span>
                    <span className={`t11 judgment-rate ${tone(c.rate)}`}>{pct(c.rate)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="box px6 settle-assets">
            {chapterEdition ? <div className="summary-values">
              <span><span className="settle-total-label">{showingBankruptcyResult ? RECOVERY_COPY.bankrupt.beforeTotal : '총자산'}</span> {won(rec.total)}원</span>
              {!rec.holdings.length && rec.total === rec.cash && rec.cash >= 0 && !showingBankruptcyResult ? <span>전액 현금</span>
                : <span className={rec.cash < 0 ? 'warn-t' : undefined}>현금 {won(rec.cash)}원</span>}
            </div> : <>
            <div className="kv settle-total">
              <span className="t9 sub">{showingBankruptcyResult ? RECOVERY_COPY.bankrupt.beforeTotal : '총자산'}</span>
              <span className="t11">{won(rec.total)}원</span>
            </div>
            <div className="kv">
              <span className="t9 sub">그중 현금</span>
              <span className={`t9${rec.cash < 0 ? ' down' : ''}`}>{won(rec.cash)}원</span>
            </div>
            </>}
            {/* 신용(빚투): 총자산은 빌린 돈을 뺀 내 돈. 담보 부족이면 내일 아침 반대매매 예고 */}
            {rec.credit && rec.credit.debt > 0 && (
              <>
                <div className="kv">
                  <span className="t9 sub">신용 빌린 돈</span>
                  <span className="t9">-{won(rec.credit.debt)}원</span>
                </div>
                <div className="kv">
                  <span className="t9 sub">담보 비율</span>
                  <span className={`t9${rec.credit.short ? ' warn-t' : ''}`} role={rec.credit.short ? 'status' : undefined}>
                    {ratioText(rec.credit.ratio)}
                    {rec.credit.short ? ' · 내일 반대매매' : ''}
                  </span>
                </div>
              </>
            )}
          </div>
          {chapterEdition && noHoldings && <span className="t9 sub">보유 종목이 없었어요</span>}
          {(visibleHoldings.length > 0 || (!chapterEdition && noHoldings)) && (
            <SettlementList label={showingBankruptcyResult ? RECOVERY_COPY.bankrupt.beforeHoldings : '보유 종목 등락'}
              compactLabel={showingBankruptcyResult ? '정리 전 보유 종목' : '보유 종목'}
              summary={combinedChange == null ? '합계 없음' :
                <span className={tone(combinedChange)}>합계 {pct(combinedChange)}</span>}>
              <div className="rows">
                {noHoldings && <span className="t9 sub">가진 종목이 없었어요</span>}
                {visibleHoldings.map((h) => (
                    <div key={h.stock} className="r">
                      <Logo stock={stockOf(h.stock)} size={28} />
                      <span className="t11 nm">{stockOf(h.stock).name}</span>
                      <span className={`t11 ${tone(h.change)}`}>{chapterEdition && !Number.isFinite(h.change) ? '기록 없음' : pct(h.change)}</span>
                    </div>
                  ))}
              </div>
            </SettlementList>
          )}
          {sold.length > 0 && (
            <SettlementList label="오늘 매도한 종목" compactLabel="매도"
              summary={realized == null ? '기록 없음' :
                <span className={tone(realized)}>합계 {signedWon(realized)}</span>}>
              <div className="rows">
                {/* 이름 줄과 값 줄을 나눈다 (한 줄에 수량·판 손익까지 넣으면 이름이 한두 글자로 잘려서). 오른쪽은 판 손익률 */}
                {sold.map((s) => (
                  <div key={s.stock} className="r call">
                    <Logo stock={stockOf(s.stock)} size={28} />
                    <span className="nm">
                      <span className="t11">{stockOf(s.stock).name}</span>
                      <span className="t9 sub">
                        {won(s.qty)}주{s.pnl != null && <span className={tone(s.rate ?? 0)}> · {signedWon(s.pnl)}</span>}
                      </span>
                    </span>
                    {s.rate != null && <span className={`t11 ${tone(s.rate)}`}>{pct(s.rate)}</span>}
                  </div>
                ))}
              </div>
            </SettlementList>
          )}
          {ordinary.length > 0 && <SettlementList label={pinned.length ? '그 밖의 소식' : '오늘 있었던 일'}
            summary={firstStory?.text}>
            {eventList(ordinary)}
          </SettlementList>}
          {chapterEdition && <span ref={end} className="settle-content-end" aria-hidden="true" />}
        </div>
        <ActionRow className="settle-btns">
          {hasMore && <Icon name="chevron-down" size={16} className="settle-more" />}
          <ActionButton variant="primary" aria-disabled={reviewing || undefined} onClick={() => void requestClose()}>
            {reviewing ? RECOVERY_COPY.saving : notice?.phase === 'preview' ? RECOVERY_COPY.preview.confirm : '닫기'}
          </ActionButton>
        </ActionRow>
      </Panel>
    </div>
  );
}

function SettlementList({ label, compactLabel = label, summary, children }: {
  label: string; compactLabel?: string; summary: React.ReactNode; children: React.ReactNode;
}) {
  if (chapterEdition) {
    return <SummaryDetails label={compactLabel} summary={summary} oneLine>{children}</SummaryDetails>;
  }
  return <div className="settle-group">
    <span className="t9 sub lab">{label}</span>
    {children}
  </div>;
}
