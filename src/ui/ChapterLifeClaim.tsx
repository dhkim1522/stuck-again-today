import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getToken, NetError, TOKEN_KEY } from '../net/client.ts';
import { claimLifeRun } from '../net/lifeVerification.ts';
import type { Me } from '../net/types.ts';
import { lifeMember } from './chapterAccount.ts';
import { flushLifeInputs, loadLifeClaimProof, rememberLifeClaim } from './chapterStore.ts';
import { ActionButton, TextButton } from './UiChrome.tsx';

type Destination = { token: string; member: Me };
type Feedback = 'pending' | 'retry' | 'conflict';
type ClaimView =
  | { kind: 'loading' | 'local' | 'login' | 'unavailable' }
  | { kind: 'ready'; destination: Destination; feedback?: Feedback }
  | { kind: 'saved'; destination: Destination };

const feedbackText: Record<Feedback, string> = {
  pending: '완주 기록을 확인하는 중이에요. 잠시 뒤에 다시 시도해 주세요.',
  retry: '지금 계정에 보관하지 못했어요. 잠시 뒤에 다시 시도해 주세요.',
  conflict: '다른 계정에 이미 보관한 기록이에요.',
};

const viewText: Record<ClaimView['kind'], string> = {
  loading: '보관할 수 있는 기록인지 확인하고 있어요.',
  local: '이 기록은 계정에 보관할 수 없어요.',
  login: '기록은 나만 볼 수 있어요.',
  unavailable: '보관할 수 있는 기록인지 확인하지 못했어요.',
  ready: '기록은 나만 볼 수 있어요.',
  saved: '계정에 완주 기록을 보관했어요.',
};

export function ChapterLifeClaim({ runId, base, accountVersion, onOpenAccount }: {
  runId: string; base: string; accountVersion: number; onOpenAccount: () => void;
}) {
  const [view, setView] = useState<ClaimView>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const section = useRef<HTMLElement>(null);
  const previousAccountVersion = useRef(accountVersion);
  const reload = () => setAttempt(value => value + 1);

  useLayoutEffect(() => {
    if (previousAccountVersion.current !== accountVersion) section.current?.focus({ preventScroll: true });
    previousAccountVersion.current = accountVersion;
  }, [accountVersion]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === TOKEN_KEY || event.key === null) reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    let active = true;
    setView({ kind: 'loading' });
    const load = async () => {
      const proof = await loadLifeClaimProof(runId);
      if (!active) return;
      if (!proof) return setView({ kind: 'local' });
      const token = getToken();
      if (!token) return setView({ kind: 'login' });
      const member = await lifeMember(base, token);
      if (!active) return;
      if (token !== getToken()) return reload();
      if (!member) return setView({ kind: 'login' });
      const destination = { token, member };
      if (proof.claimedBy === member.id) setView({ kind: 'saved', destination });
      else setView({ kind: 'ready', destination, feedback: proof.claimedBy === undefined ? undefined : 'conflict' });
    };
    void load().catch(() => { if (active) setView({ kind: 'unavailable' }); });
    return () => { active = false; };
  }, [accountVersion, attempt, base, runId]);

  const confirm = async (destination: Destination) => {
    if (inFlight.current) return;
    if (destination.token !== getToken()) return reload();
    inFlight.current = true;
    setSaving(true);
    try {
      const proof = await loadLifeClaimProof(runId);
      if (destination.token !== getToken()) return reload();
      if (!proof) return setView({ kind: 'local' });
      flushLifeInputs();
      // 확인한 계정과 요청을 같은 세션으로 고정한다.
      const result = await claimLifeRun(runId, proof.token, { base, token: destination.token });
      if (result?.runId !== runId || !Number.isSafeInteger(result.finalNetWorth)) throw new Error('Invalid claim response');
      await rememberLifeClaim(runId, destination.member.id);
      if (destination.token !== getToken()) return reload();
      setView({ kind: 'saved', destination });
    } catch (error) {
      if (destination.token !== getToken()) return reload();
      if (error instanceof NetError) {
        if (error.code === 'need-login' || error.code === 'need-signup') return setView({ kind: 'login' });
        if (error.code === 'not-found' || error.code === 'bad-request') return setView({ kind: 'local' });
        if (error.code === 'not-completed' || error.code === 'conflict') {
          return setView({ kind: 'ready', destination, feedback: error.code === 'not-completed' ? 'pending' : 'conflict' });
        }
      }
      setView({ kind: 'ready', destination, feedback: 'retry' });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  const destination = view.kind === 'ready' || view.kind === 'saved' ? view.destination.member : undefined;
  let message = viewText[view.kind];
  if (view.kind === 'ready' && view.feedback) message = feedbackText[view.feedback];
  if (saving) message = '계정에 완주 기록을 보관하고 있어요.';
  return (
    <section ref={section} tabIndex={-1} className="life-ending-claim" aria-labelledby="life-claim-title">
      <h2 id="life-claim-title">계정에 완주 기록 보관</h2>
      <div role="status">
        {destination && <p>{view.kind === 'saved' ? '보관한 계정' : '보관할 계정'} <strong>{destination.nickname || destination.loginId}</strong>
          {destination.nickname && destination.loginId && <> ({destination.loginId})</>}</p>}
        <p>{message}</p>
      </div>
      {view.kind === 'unavailable' && <ActionButton textSize="small" onClick={reload}>다시 확인하기</ActionButton>}
      {view.kind === 'login' && <ActionButton textSize="small" onClick={onOpenAccount}>로그인</ActionButton>}
      {view.kind === 'ready' && <>
        {view.feedback !== 'conflict' && <ActionButton textSize="small" disabled={saving}
          onClick={() => void confirm(view.destination)}>
          {view.feedback ? '다시 시도하기' : '계정에 보관하기'}
        </ActionButton>}
        <TextButton className="life-ending-change-account" disabled={saving} onClick={onOpenAccount}>다른 계정으로 로그인</TextButton>
      </>}
    </section>
  );
}
