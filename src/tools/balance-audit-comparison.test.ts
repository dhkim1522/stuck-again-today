import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { compareAudits, type RecoveryAuditOutcome } from './balance-audit-comparison.ts';
import { STRATEGY_IDS } from './balance-audit-strategies.ts';

const tempDirectories: string[] = [];

afterEach(() => {
  for (const name of tempDirectories.splice(0)) rmSync(name, { force: true, recursive: true });
});

function auditFixture() {
  const folder = mkdtempSync(join(tmpdir(), 'balance-audit-'));
  tempDirectories.push(folder);
  const write = (mode: 'legacy' | 'recovery', duplicate = false) => {
    const directory = join(folder, mode);
    mkdirSync(directory);
    const markets = LIFE_AGES.map(age => ({
      age, dataVersion: `${mode}-${age}`, days: 240, entryDate: '2000-01-01', endDate: '2000-12-31',
    }));
    const runs = STRATEGY_IDS.map((strategy, index) => {
      const cash = mode === 'legacy' ? 5_000_000 : 6_000_000;
      const recovery: RecoveryAuditOutcome = {
        confirmedSettlements: index ? 0 : 6, crisisEntries: index ? 0 : 1, crisisCleared: 0,
        bankruptcies: index ? 0 : 1, reinvestmentsRestored: index ? 0 : 1, firstRebuys: 0,
        shopShifts: 1, shopShiftIncome: 80_000, budgetWeeks: 0, saved: 0, adjusted: 0,
        finalPhase: index ? 'normal' : 'recovered',
      };
      return {
        strategy: duplicate ? STRATEGY_IDS[0] : strategy, decisionSeed: 'balance-audit-v1/1',
        responsePolicy: 'income', endingReached: true, finalCash: cash, growthFromStart: cash / 5_000_000 - 1,
        totalInvestmentProfit: cash - 5_000_000, totalLifeCashFlow: 0, wealth: { maxDrawdown: 0 },
        ...(mode === 'recovery' ? { recovery } : {}),
        chapters: markets.map(market => ({
          startCash: cash, endCash: cash, marketVersion: market.dataVersion, age: market.age, days: market.days,
          startDate: market.entryDate, endDate: market.endDate, orders: 0, cardsChosen: 0, storyChoices: 0,
          response: { settlementShortfallDays: 0, insolventSettlementDays: 0, longestInsolvency: 0, resolvedInsolvencyEpisodes: 0,
            saleOrders: 0, saleProceeds: 0, saleOpportunityDays: 0, incomeOpportunityDays: 0, incomeDays: 0, incomeWon: 0,
            longestNoOrderStreak: 0 },
        })),
      };
    });
    writeFileSync(join(directory, 'summary.json'), JSON.stringify({ markets, seedOffset: 1, decisionSeeds: 1 }));
    writeFileSync(join(directory, 'runs.json'), JSON.stringify(runs));
    return directory;
  };
  return { output: join(folder, 'compare'), write };
}

describe('paired balance audit', () => {
  it('pairs a seed and strategy, and reports the conditional rate using bankruptcies only', () => {
    const { write, output } = auditFixture();
    compareAudits(output, write('legacy'), write('recovery'));
    const report = JSON.parse(readFileSync(join(output, '비교-요약.json'), 'utf8'));
    expect(report.비교_판수).toBe(7);
    expect(report.지표).toContainEqual(expect.objectContaining({
      성향: '전체', 대응: '소득 우선', 지표: '파산 후 재투자 자격 회복률',
      구판: null, 신규판: 100, 신규판_집계대상: 1, 차이: null,
    }));
    expect(report.지표).toContainEqual(expect.objectContaining({
      성향: '전체', 대응: '소득 우선', 지표: '최종 자산 중앙값', 짝별차이_중앙값: 1_000_000,
    }));
    const csv = readFileSync(join(output, '짝별-차이.csv'), 'utf8');
    expect(csv).toContain('신규판_생활비_절감_원');
    expect(csv.trimEnd().split('\r\n')).toHaveLength(8);
  });

  it('rejects duplicate keys even when the two inputs contain the same number of lives', () => {
    const { write, output } = auditFixture();
    expect(() => compareAudits(output, write('legacy'), write('recovery', true))).toThrow('짝비교 원자료');
  });
});
