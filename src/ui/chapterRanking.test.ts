import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getToken, memoryStore, NetError, setToken, setTokenStore } from '../net/client.ts';
import { lifeRankStatus, rankLifeRun } from '../net/lifeVerification.ts';
import { bindGuestLifeRank, closeLifeRank, loadCompletedLives, loadLifeClaimProof, loadPendingLifeRanks,
  type LifeRankIntent } from './chapterStore.ts';
import { findGuestLifeRank, flushLifeRanks, queueGuestLifeRank } from './chapterRanking.ts';

vi.mock('../net/lifeVerification.ts', () => ({
  lifeServerUrl: () => 'http://life.local',
  lifeRankSession: async (token: string) => 'hash-' + token,
  lifeRankStatus: vi.fn(),
  rankLifeRun: vi.fn(),
}));
vi.mock('./chapterStore.ts', () => ({
  bindGuestLifeRank: vi.fn(), closeLifeRank: vi.fn(), flushLifeInputs: vi.fn(), loadCompletedLives: vi.fn(),
  loadLifeClaimProof: vi.fn(), loadPendingLifeRanks: vi.fn(),
}));

const rankStatus = vi.mocked(lifeRankStatus);
const getProof = vi.mocked(loadLifeClaimProof);
const getPending = vi.mocked(loadPendingLifeRanks);
const pending: LifeRankIntent = { runId: 'finish', session: 'hash-member-a', source: 'finish' };
const complete = { completed: true, claimed: false, ranked: false };
const connection = { base: 'http://life.local', token: 'member-a' };
let work: Promise<boolean>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('BroadcastChannel', undefined);
  vi.stubGlobal('navigator', { locks: { request: (_name: string, drain: () => Promise<boolean>) => work = drain() } });
  setTokenStore(memoryStore());
  setToken('member-a');
  rankStatus.mockResolvedValue(complete);
  getProof.mockResolvedValue({ token: 'run-proof', rankBound: true });
  getPending.mockImplementation(async session => session === pending.session ? [pending] : []);
  vi.mocked(rankLifeRun).mockResolvedValue({ runId: pending.runId, finalNetWorth: 0 });
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('검증 완료 전에는 게시하지 않고, 연결이 돌아오면 원래 세션으로 재시도한다', async () => {
  rankStatus.mockRejectedValueOnce(new NetError('network')).mockResolvedValueOnce({ ...complete, completed: false });
  flushLifeRanks();
  await work;
  expect(rankLifeRun).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(5000);
  expect(rankLifeRun).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(5000);
  expect(rankLifeRun).toHaveBeenCalledExactlyOnceWith(pending.runId, 'run-proof', connection);
  expect(closeLifeRank).toHaveBeenCalledExactlyOnceWith(pending);
});

it('검증 요청 중 계정이 바뀌면 원래 완주 의도를 유지하고 두 계정 모두에 게시하지 않는다', async () => {
  rankStatus.mockImplementationOnce(async () => { setToken('member-b'); return complete; });
  flushLifeRanks();
  await work;
  await vi.advanceTimersByTimeAsync(0);
  flushLifeRanks();
  await work;
  expect(getPending).toHaveBeenLastCalledWith('hash-member-b');
  expect(rankLifeRun).not.toHaveBeenCalled();
  expect(closeLifeRank).not.toHaveBeenCalled();
});

it('완주 당시 후보 세션이 만료됐거나 게스트 세션이면 자동 의도를 풀어 다시 직접 고르게 한다', async () => {
  vi.mocked(rankLifeRun).mockRejectedValueOnce(new NetError('need-login', 401));
  flushLifeRanks();
  await work;
  expect(closeLifeRank).toHaveBeenCalledExactlyOnceWith(pending, true);
});

it('이전 비공개 기록과 이미 등록한 기록을 건너뛰고 지금 등록할 수 있는 게스트 기록을 찾는다', async () => {
  vi.mocked(loadCompletedLives).mockResolvedValue(['local', 'claimed-in-browser', 'queued', 'claimed-on-server', 'ready']
    .map(runId => ({ runId, name: '', finalCash: 0, chapters: [], facts: [] })));
  getProof.mockResolvedValueOnce(undefined).mockResolvedValueOnce({ token: 'local-claimed', claimedBy: 1 })
    .mockResolvedValueOnce({ token: 'bound', rankBound: true }).mockResolvedValue({ token: 'proof' });
  rankStatus.mockResolvedValueOnce({ ...complete, claimed: true });
  expect(await findGuestLifeRank(connection.base)).toEqual({ runId: 'ready', waiting: false });
  expect(rankStatus.mock.calls.map(call => call[1])).toEqual(['claimed-on-server', 'ready']);
});

it('게스트가 방금 로그인할 때 받은 세션으로만 의도를 기록한다', async () => {
  await queueGuestLifeRank('guest-run', 'member-b');
  expect(bindGuestLifeRank).not.toHaveBeenCalled();
  getPending.mockResolvedValue([]);
  await queueGuestLifeRank('guest-run', getToken()!);
  await work;
  expect(bindGuestLifeRank).toHaveBeenCalledExactlyOnceWith('guest-run', 'hash-member-a');
});
