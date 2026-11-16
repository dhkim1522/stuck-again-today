import { describe, expect, it } from 'vitest';
import { b64url, checkPassword, checkSecret, drawPrize, fromB64url, hashPassword, hashSecret, randomCode, randomUnit } from '../src/crypto.ts';
import { CODE_CHARS, LOTTERY, PACE_SLACK_DAYS } from '../src/rules.ts';
import { isDate, kst, maxReachableIndex, tradingIndex } from '../src/time.ts';
import { decodeCbor, derToRaw, originMatches, parseClientData, verifyAssertion, verifyRegistration } from '../src/webauthn.ts';
import { encodeCbor, rawToDer, SoftAuthenticator } from './softAuthenticator.ts';

describe('암호', () => {
  it('비밀번호 해시: 맞는 것만, 반복 수가 바뀌면 다시 만들라고', async () => {
    const h = await hashPassword('abcd1234');
    expect(h.startsWith('pbkdf2-sha256$50000$')).toBe(true);
    expect(await checkPassword('abcd1234', h)).toEqual({ ok: true, rehash: false });
    expect((await checkPassword('abcd1235', h)).ok).toBe(false);
    const old = await hashPassword('abcd1234', 1000);
    expect(await checkPassword('abcd1234', old)).toEqual({ ok: true, rehash: true });
    expect(h).not.toBe(await hashPassword('abcd1234'));
  });

  it('복구 코드 해시', async () => {
    const h = await hashSecret('K7QM2X9PW4TB');
    expect(await checkSecret('K7QM2X9PW4TB', h)).toBe(true);
    expect(await checkSecret('K7QM2X9PW4TC', h)).toBe(false);
  });

  it('코드 글자에 0·O·1·I가 없다', () => {
    expect(CODE_CHARS).toHaveLength(32);
    for (const ch of '0O1I') expect(CODE_CHARS).not.toContain(ch);
    for (let i = 0; i < 200; i++) expect(randomCode(6)).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
  });

  it('base64url 왕복', () => {
    const b = new Uint8Array([0, 255, 62, 63, 1, 2, 3]);
    expect(fromB64url(b64url(b))).toEqual(b);
  });

  it('복권 확률표: 합 1, 경계에서 맞는 금액', () => {
    expect(LOTTERY.reduce((s, r) => s + r.p, 0)).toBeCloseTo(1, 12);
    expect(drawPrize(0)).toBe(0);
    expect(drawPrize(0.4999)).toBe(0);
    expect(drawPrize(0.5)).toBe(5_000);
    expect(drawPrize(0.75)).toBe(10_000);
    expect(drawPrize(0.9)).toBe(50_000);
    expect(drawPrize(0.97)).toBe(100_000);
    expect(drawPrize(0.995)).toBe(1_000_000);
    expect(drawPrize(0.99999)).toBe(1_000_000);
  });

  it('복권 20만 장을 뽑으면 확률표와 비슷하다', () => {
    const n = 200_000;
    const count = new Map<number, number>();
    for (let i = 0; i < n; i++) {
      const p = drawPrize(randomUnit());
      count.set(p, (count.get(p) ?? 0) + 1);
    }
    for (const r of LOTTERY) expect(Math.abs((count.get(r.prize) ?? 0) / n - r.p)).toBeLessThan(Math.max(0.004, r.p * 0.15));
    const mean = [...count].reduce((s, [p, c]) => s + p * c, 0) / n;
    expect(mean).toBeGreaterThan(11_000);
    expect(mean).toBeLessThan(17_000);
  });
});

describe('시각', () => {
  it('한국 날짜와 분', () => {
    const t = kst(Date.UTC(2026, 10, 16, 5, 30));
    expect(t).toMatchObject({ kstDate: '2026-11-16', kstMinute: 14 * 60 + 30 });
    expect(kst(Date.UTC(2026, 10, 16, 15, 0)).kstDate).toBe('2026-11-17');
  });

  it('날짜·거래일', () => {
    expect(isDate('2026-11-16')).toBe(true);
    expect(isDate('2026-02-30')).toBe(false);
    // 세상의 첫 거래일 2026-01-02 (금), 그다음 1월 5일 (월). 신정·주말은 쉰다
    expect(tradingIndex('2026-01-02')).toBe(0);
    expect(tradingIndex('2026-01-05')).toBe(1);
    expect(tradingIndex('2026-01-01')).toBe(-1);
    expect(tradingIndex('2026-01-04')).toBe(-1);
    expect(tradingIndex('2026-12-25')).toBe(-1);
  });

  it('빠르기 검사: 6.5시간마다 거래일 하나 + 여유', () => {
    const h = 3_600_000;
    expect(maxReachableIndex(10, 0, 0, 6.5)).toBe(10 + PACE_SLACK_DAYS);
    expect(maxReachableIndex(10, 0, 6.5 * h - 1, 6.5)).toBe(10 + PACE_SLACK_DAYS);
    expect(maxReachableIndex(10, 0, 13 * h, 6.5)).toBe(12 + PACE_SLACK_DAYS);
    expect(maxReachableIndex(10, 0, 0, 0)).toBe(Infinity);
  });
});

describe('패스키 확인', () => {
  const rpId = 'localhost';
  const origin = 'http://localhost:5173';
  const regOptions = { challenge: b64url(new Uint8Array(32).fill(7)), rp: { id: rpId, name: 'x' }, user: { id: 'dTE', name: 'dong', displayName: '동현' }, pubKeyCredParams: [] };

  for (const alg of [-7, -257] as const) {
    it(`등록 → 로그인 서명 (${alg === -7 ? 'ES256' : 'RS256'})`, async () => {
      const dev = new SoftAuthenticator(origin, alg);
      const reg = await dev.create(regOptions);
      expect(parseClientData(reg.response.clientDataJSON).data).toMatchObject({ type: 'webauthn.create', origin });
      const r = await verifyRegistration({ clientDataJSON: reg.response.clientDataJSON, attestationObject: reg.response.attestationObject, rawId: reg.rawId, rpId });
      expect(r.key.alg).toBe(alg);
      const a1 = await dev.get({ challenge: 'abc', rpId, allowCredentials: [] });
      const v = await verifyAssertion({
        clientDataRaw: fromB64url(a1.response.clientDataJSON),
        authenticatorData: a1.response.authenticatorData,
        signature: a1.response.signature,
        rpId,
        key: r.key,
        storedCount: r.signCount,
      });
      expect(v.signCount).toBe(1);
      // 서명 횟수가 그대로면 (복제된 키) 막는다
      await expect(
        verifyAssertion({ clientDataRaw: fromB64url(a1.response.clientDataJSON), authenticatorData: a1.response.authenticatorData, signature: a1.response.signature, rpId, key: r.key, storedCount: 1 }),
      ).rejects.toThrow();
      // 글을 바꾸면 서명이 맞지 않다
      const other = new TextEncoder().encode(JSON.stringify({ type: 'webauthn.get', challenge: 'abd', origin }));
      await expect(
        verifyAssertion({ clientDataRaw: other, authenticatorData: a1.response.authenticatorData, signature: a1.response.signature, rpId, key: r.key, storedCount: 0 }),
      ).rejects.toThrow('서명');
      // 다른 RP ID
      await expect(verifyAssertion({ clientDataRaw: fromB64url(a1.response.clientDataJSON), authenticatorData: a1.response.authenticatorData, signature: a1.response.signature, rpId: 'evil.example', key: r.key, storedCount: 0 })).rejects.toThrow('RP ID');
    });
  }

  it('키 id가 다르면 등록 실패', async () => {
    const dev = new SoftAuthenticator(origin);
    const reg = await dev.create(regOptions);
    await expect(verifyRegistration({ clientDataJSON: reg.response.clientDataJSON, attestationObject: reg.response.attestationObject, rawId: b64url(new Uint8Array(16)), rpId })).rejects.toThrow();
  });

  it('출처: RP ID와 그 아래 이름, https (localhost만 http)', () => {
    expect(originMatches('http://localhost:5173', 'localhost')).toBe(true);
    expect(originMatches('https://stuck-again-today.pages.dev', 'stuck-again-today.pages.dev')).toBe(true);
    expect(originMatches('https://abc123.stuck-again-today.pages.dev', 'stuck-again-today.pages.dev')).toBe(true);
    expect(originMatches('http://stuck-again-today.pages.dev', 'stuck-again-today.pages.dev')).toBe(false);
    expect(originMatches('https://evil-stuck-again-today.pages.dev', 'stuck-again-today.pages.dev')).toBe(false);
  });

  it('CBOR 왕복과 DER 서명', () => {
    const m = new Map<number | string, number | string | Uint8Array>([
      [1, 2],
      [-3, new Uint8Array([1, 2, 3])],
      ['fmt', 'none'],
      [3, -257],
      [4, 70000],
    ]);
    const [v, end] = decodeCbor(encodeCbor(m));
    expect(v).toEqual(m);
    expect(end).toBe(encodeCbor(m).length);
    const raw = new Uint8Array(64).map((_, i) => (i === 0 || i === 32 ? 0x80 : i));
    expect(derToRaw(rawToDer(raw))).toEqual(raw);
  });
});
