import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CURRENT_LIFE_MARKET_GENERATOR, LIFE_RULESET } from '../engine/lifeVerification.ts';
import { enrollLife } from './lifeVerification.ts';

const result = {
  ruleset: LIFE_RULESET,
  marketGenerator: CURRENT_LIFE_MARKET_GENERATOR,
  runId: '72cc2df0-2e2a-4c8c-b3ef-75cb243262a3',
  token: 'a'.repeat(43),
  runSeed: '0123456789abcdef0123456789abcdef',
};
const fetch = vi.fn<typeof globalThis.fetch>();

beforeEach(() => {
  vi.stubEnv('MODE', 'chapters');
  vi.stubGlobal('location', { hostname: 'localhost' });
  vi.stubGlobal('fetch', fetch);
});

afterEach(() => {
  fetch.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('요청이 판별 시장 생성을 지정하고 서버가 발급한 시드와 증명을 함께 읽는다', async () => {
  fetch.mockResolvedValue(Response.json(result, { status: 201 }));

  await expect(enrollLife()).resolves.toEqual({ runId: result.runId, token: result.token, runSeed: result.runSeed });
  expect(fetch).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/\/api\/life-runs$/), expect.objectContaining({
    method: 'POST', body: JSON.stringify({ ruleset: LIFE_RULESET, marketGenerator: CURRENT_LIFE_MARKET_GENERATOR }),
  }));
});

it.each([
  null,
  { ...result, ruleset: 'old-ruleset' },
  { ...result, marketGenerator: 'seeded-v1' },
  { ...result, marketGenerator: undefined },
  { ...result, runSeed: undefined },
  { ...result, runSeed: result.runSeed.toUpperCase() },
  { ...result, runSeed: result.runSeed + '\n' },
  { ...result, runId: '../another-run' },
  { ...result, token: '' },
])('비정상 등록 응답에서 서버 검증 정보를 남기지 않는다', async response => {
  fetch.mockResolvedValue(Response.json(response, { status: 201 }));
  await expect(enrollLife()).resolves.toBeUndefined();
});

it.each([new Response(null, { status: 503 }), new Response('invalid json')])(
  'HTTP 오류나 손상된 JSON에서 서버 검증 정보를 남기지 않는다', async response => {
    fetch.mockResolvedValue(response);
    await expect(enrollLife()).resolves.toBeUndefined();
  },
);

it('연결이 끊겨도 로컬 판을 시작할 수 있게 한다', async () => {
  fetch.mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(enrollLife()).resolves.toBeUndefined();
});

it('제품 빌드는 로컬 주소에서도 서버를 켜지 않고 시장을 기기에서 만든다', async () => {
  vi.stubEnv('VITEST', '');
  vi.resetModules();
  const product = await import('./lifeVerification.ts');

  expect(product.lifeServerUrl()).toBe('');
  await expect(product.enrollLife()).resolves.toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});
