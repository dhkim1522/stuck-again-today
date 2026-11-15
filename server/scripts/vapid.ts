// 닫아 둔 동안의 알림(push.ts)의 VAPID 열쇠 한 쌍을 새로 만든다.
//   npx tsx scripts/vapid.ts <파일>   → 파일에 {"public": "...", "private": "..."} (화면에는 공개 열쇠만)
// 공개 열쇠는 wrangler.toml의 VAPID_PUBLIC에, 비밀 열쇠는 저장소에 올리지 않고
//   npx wrangler secret put VAPID_PRIVATE [--env test]   (값을 붙여 넣거나 파일을 넘긴다)
// 로 넣은 뒤 파일은 지운다. 열쇠를 바꾸면 그전 구독은 쓸 수 없게 되고, 게임이 다음에 열릴 때 새 열쇠로 다시 구독한다(src/ui/push.ts).

import { writeFileSync } from 'node:fs';

const b64url = (b: Uint8Array) => Buffer.from(b).toString('base64url');

const file = process.argv[2];
if (!file) throw new Error('열쇠를 적을 파일 이름을 주세요');
const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
const pub = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
writeFileSync(file, JSON.stringify({ public: b64url(pub), private: jwk.d }));
console.log(b64url(pub));
