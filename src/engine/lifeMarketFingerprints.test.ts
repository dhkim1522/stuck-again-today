import { expect, it } from 'vitest';
import saved from './lifeMarketFingerprints.json';
import { runFingerprints, type FingerprintVersion } from '../tools/market-fingerprint.ts';

// 진행 중인 판은 저장된 dataVersion과 가격·기사를 그대로 다시 만든다.
// v3는 글을 뺀 지문이다. 전체 기준값(v1·v2 판 8개씩, v3 판 4개)은 `npx tsx src/tools/market-fingerprint.ts check`로 대조한다.
it.each(['v1:0', 'v1:5', 'v2:0', 'v2:5', 'v3:0'])('%s 판의 다섯 장 가격과 기사가 바뀌지 않는다', key => {
  const [version, index] = key.split(':');
  expect(runFingerprints(version as FingerprintVersion, Number(index))).toEqual((saved as unknown as Record<string, string[]>)[key]);
});
