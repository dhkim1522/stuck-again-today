import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getToken } from '../net/client.ts';
import { fetchLifeRankings, type LifeRankings } from '../net/lifeVerification.ts';
import type { Session } from '../net/types.ts';
import { AccountFlow, type AccountActions } from './Account.tsx';
import { Icon } from './art.tsx';
import { BackButton } from './BackButton.tsx';
import { useBackStep } from './backstep.ts';
import { createChapterAccount, lifeMember } from './chapterAccount.ts';
import { findGuestLifeRank, flushLifeRanks, hasPendingLifeRank, queueGuestLifeRank, watchLifeRanks } from './chapterRanking.ts';
import { won } from './format.ts';
import { ActionButton, Panel, PanelHeader } from './UiChrome.tsx';
import './chapterRanking.css';

type View = { token: string | null; ranking: LifeRankings; guest: boolean; pending: boolean; guestRun?: string;
  checkingProof?: boolean; waitingProof?: boolean; proofError?: boolean };
type AccountVisit = { runId?: string; actions: AccountActions; session?: Session; refreshIfChanged: () => void };

function RankAmount({ amount }: { amount: number }) {
  return <strong className="life-rank-amount">{amount < 0 ? '−' : ''}{won(Math.abs(amount))}<span>원</span></strong>;
}

export function ChapterRanking({ base, runId, onBack }: { base: string; runId?: string; onBack: () => void }) {
  const [view, setView] = useState<View>();
  const [failed, setFailed] = useState(false);
  const [visit, setVisit] = useState<AccountVisit>();
  const [publishFailure, setPublishFailure] = useState<{ runId: string; token: string }>();
  const [attempt, setAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const openedAccount = useRef<AccountVisit>(undefined);

  const refresh = () => setAttempt(number => number + 1);
  useEffect(() => watchLifeRanks(refresh), []);
  useLayoutEffect(() => {
    if (!visit) heading.current?.focus({ preventScroll: true });
  }, [visit]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const token = getToken();
    setView(previous => previous?.token === token ? previous : undefined);
    setFailed(false);
    const load = async () => {
      const [ranking, pending] = await Promise.all([
        fetchLifeRankings(base, token), token ? hasPendingLifeRank(token) : false,
      ]);
      // A pending finish checks its own still-current token. A parallel /me request
      // could otherwise discard an expired session before the publisher sees it.
      const guest = !pending && (!token || !await lifeMember(base, token));
      if (!active) return;
      if (token !== getToken()) return refresh();
      const next = { token, ranking, guest, pending };
      setView(previous => ({ ...next, checkingProof: guest, waitingProof: guest && previous?.waitingProof }));
      if (!guest) return;
      try {
        const candidate = await findGuestLifeRank(base, runId);
        if (!active) return;
        if (token !== getToken()) return refresh();
        setView({ ...next, guestRun: candidate.runId, waitingProof: candidate.waiting });
        if (candidate.waiting) timer = setTimeout(refresh, 5000);
      } catch {
        if (active) setView({ ...next, proofError: true });
      }
    };
    void load().catch(() => {
      if (!active) return;
      if (token !== getToken()) return refresh();
      setView(undefined);
      setFailed(true);
    });
    return () => { active = false; clearTimeout(timer); };
  }, [attempt, base, runId]);

  const openAccount = (candidate?: string) => {
    if (openedAccount.current) return;
    let token = getToken();
    const actions = createChapterAccount(session => { next.session = session; });
    const trackAuthentication = async <Result,>(request: Promise<Result>) => {
      try {
        return await request;
      } finally {
        // A request may finish after the player closes the dialog.
        if (openedAccount.current !== next) next.refreshIfChanged();
      }
    };
    const next: AccountVisit = {
      runId: candidate,
      actions: {
        ...actions,
        signup: (...args) => trackAuthentication(actions.signup(...args)),
        login: (...args) => trackAuthentication(actions.login(...args)),
        loginPasskey: () => trackAuthentication(actions.loginPasskey()),
        resetPassword: (...args) => trackAuthentication(actions.resetPassword(...args)),
      },
      refreshIfChanged() {
        const currentToken = getToken();
        if (!next.session && token === currentToken) return;
        token = currentToken;
        flushLifeRanks();
        refresh();
      },
    };
    openedAccount.current = next;
    setVisit(next);
  };
  const queueRecord = (record: { runId: string; token: string }) => {
    setPublishFailure(undefined);
    void queueGuestLifeRank(record.runId, record.token).then(refresh, () => setPublishFailure(record));
  };
  const closeAccount = (closed: AccountVisit, completed = false) => {
    if (openedAccount.current !== closed) return;
    openedAccount.current = undefined;
    setVisit(undefined);
    const session = closed.session;
    if (completed && closed.runId && session?.me.member) queueRecord({ runId: closed.runId, token: session.token });
    closed.refreshIfChanged();
  };
  useBackStep(true, 1, onBack);
  useBackStep(!!visit, 2, () => { if (visit) closeAccount(visit); });

  const ranking = view?.ranking;
  const own = ranking?.me;
  const participants = ranking ? won(ranking.total) : '0';
  const retry = () => { flushLifeRanks(); refresh(); };

  return <>
    <Panel as="main" className="view life-ranking" aria-labelledby="life-rank-heading" inert={!!visit}
      onKeyDown={event => { if (event.key === 'Escape') onBack(); }}>
      <PanelHeader className="life-rank-header" title="자산 랭킹"
        leading={<BackButton label="뒤로" onClick={onBack} />}
        heading={{ id: 'life-rank-heading', ref: heading, tabIndex: -1 }} />
      <div className="life-rank-body" aria-busy={!view && !failed}>
        {view && ranking ? <>
          <section className="life-rank-own" aria-labelledby="life-rank-own-heading">
            <div className="life-rank-own-label">
              <h2 id="life-rank-own-heading">내 기록</h2>
              {own && <span>· 전체 {participants}명 중</span>}
            </div>
            {own ? <>
              <strong className="life-rank-placement">{won(own.rank)}위</strong>
              <p className="life-rank-nickname">{own.nickname}</p>
              <RankAmount amount={own.finalNetWorth} />
            </> : <p className="life-rank-no-own">등록된 기록 없음</p>}
            {(view.pending || view.waitingProof) && <p className="life-rank-status" role="status">완주 기록을 확인하고 있어요.</p>}
            {view.guest && !view.checkingProof && !view.waitingProof && !view.proofError &&
              <ActionButton variant={view.guestRun ? 'primary' : 'secondary'} textSize="small"
              onClick={() => openAccount(view.guestRun)}>{view.guestRun ? '랭킹에 올리기' : '로그인'}</ActionButton>}
            {view.proofError && <div className="life-rank-error">
              <p className="life-rank-status" role="alert">완주 기록을 확인할 수 없어요.</p>
              <ActionButton textSize="small" onClick={retry}>다시 시도</ActionButton>
            </div>}
            {publishFailure && publishFailure.token === view.token && <div className="life-rank-error">
              <p className="life-rank-status" role="alert">완주 기록을 등록할 수 없어요.</p>
              <ActionButton textSize="small" onClick={() => queueRecord(publishFailure)}>다시 시도</ActionButton>
            </div>}
          </section>
          <section aria-labelledby="life-rank-list-heading">
            <div className="life-rank-list-label">
              <h2 id="life-rank-list-heading">최종 순자산</h2>
              <span>참가 {participants}명</span>
            </div>
            {ranking.entries.length ? <ol className="life-rank-list" aria-label="순위 목록">
              {ranking.entries.map(({ rank, nickname, finalNetWorth }, index) => (
                <li className="life-rank-row" data-rank={rank} key={index}>
                  <span className="life-rank-number" aria-label={`${rank}위`}>{won(rank)}</span>
                  <span className="life-rank-name">{nickname}{rank <= 3 && <Icon name={rank === 1 ? 'crown' : 'medal'} size={16} />}</span>
                  <RankAmount amount={finalNetWorth} />
                </li>
              ))}
            </ol> : <p className="life-rank-empty">참가 기록 없음</p>}
          </section>
        </> : failed ? <div className="life-rank-empty life-rank-error">
          <p role="alert">랭킹을 불러올 수 없어요.</p>
          <ActionButton textSize="small" onClick={retry}>다시 시도</ActionButton>
        </div> : <p className="life-rank-empty" role="status">랭킹을 불러오고 있어요.</p>}
      </div>
    </Panel>
    {visit && <AccountFlow start="login" account={visit.actions} onClose={() => closeAccount(visit)} onDone={() => closeAccount(visit, true)} />}
  </>;
}
