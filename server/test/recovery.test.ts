import { describe, expect, it } from 'vitest';
import { lifeMarkets, recoveryLifeMarkets } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { sync } from '../../src/engine/player.ts';
import { RecordedWorld } from '../src/lifeMarket.ts';
import { completeRecoveryEvening, confirmRecoveryClose } from '../../src/engine/recovery.ts';
import { applyLifeInput, checkClock, freshLife, validInput } from '../src/verifiedLife.ts';

const market = recoveryLifeMarkets[4]!;
const { world } = openChapterMarket(market);
const close = (day: number) => ({ day, minute: TIME.afterClose });

describe('재기 서버 재생', () => {
  it('서버가 저녁의 날짜·연령·지급액·횟수를 재생하고 구판 입력을 거부', () => {
    const run = freshLife(5, undefined, market);
    run.account.retired = true;
    const t = close(run.account.startDay);
    const local = structuredClone(run.account);
    sync(local, world, t);
    const end = chapterDeadline(world.calendar, local.startDay);
    const r = completeRecoveryEvening(local, world, t, end, 'shopShift')!;
    sync(local, world, r.to);
    const input = { kind: 'shopShift', at: t } as const;
    expect(validInput(input)).toBe(true);
    expect(validInput({...input, cash: 80000})).toBe(false);
    applyLifeInput(run, input, world, 0);
    expect(run.account).toEqual(local);
    expect(() => applyLifeInput(run, { ...input, at: r.to }, world, 0)).toThrow();
    const legacy = freshLife(5, undefined, lifeMarkets[4]!);
    expect(() => applyLifeInput(legacy, input, world, 0)).toThrow();
    expect(legacy.account.recovery).toBeUndefined();
  });

  it('장후 시세 한 파일로 직접 확인을 재생하고 오프라인 경과로는 확정하지 않는다', () => {
    const run = freshLife(5, undefined, market);
    run.phase = 'playing';
    run.account.retired = true;
    run.account.cash = run.account.base = -2_000_001;
    sync(run.account, world, { day: run.account.startDay, minute: TIME.regularOpen });
    run.account.holdings[world.stocks[0]!.id] = { qty: 1, avg: 800 };
    const client = structuredClone(run.account);
    const recorded = new RecordedWorld(market);
    const start = client.startDay;
    for (let offset = 0; offset < 9; offset++) {
      const day = start + offset;
      const at = close(day);
      if (offset) {
        recorded.use([{day: world.day(day - 1), story: world.storyAt(day - 1)}]);
        sync(run.account, recorded, { day, minute: TIME.wakeMinute });
      }
      recorded.use([{day: world.day(day), story: world.storyAt(day)}]);
      sync(client, world, at);
      sync(run.account, recorded, at);
      if (offset <= 2 || offset >= 6) {
        const input = {kind: 'recoveryClose', at} as const;
        expect(validInput({...input, confirmed: 5})).toBe(false);
        run.clock = at;
        run.real = 123;
        checkClock(run, input, 123);
        expect(confirmRecoveryClose(client, world, at)).toBe(true);
        applyLifeInput(run, input, recorded, 123);
        expect(() => applyLifeInput(run, input, recorded, 123)).toThrow();
      }
      expect(run.account).toEqual(client);
      if (offset === 5) expect(client.recovery!.remaining).toBe(3);
    }
    expect(run.account.recovery!.phase).toBe('repaying');
  });
});
