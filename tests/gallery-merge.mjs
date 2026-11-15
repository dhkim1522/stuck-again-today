// tests/out/*/index.html 모음을 한 장짜리 tests/out/all.html로 합친다 (비공개 아티팩트로 올리기 좋게).
//   node tests/gallery-merge.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, 'out');
const parts = [['baseline', '바탕 점검 (주요 화면)'], ['v2', 'V2 검수 (갈림길·특별 장면·겨울·설치)'], ['notify', '알림 검수'], ['v2b', 'V2-3 사건 도감·특별 장면·차 (클릭 검수 포함)'], ['moments', '특별 장면 시간별'], ['car', '차 안 출퇴근 날별'], ['dex', '도감 스크롤·0개'], ['v2c', '최신 검수: 월급날 폰·주문 가능·차 안 폰·겨울 차·단계별 사건 그림']];
let head = '';
let body = '';
for (const [dir, title] of parts) {
  const f = join(OUT, dir, 'index.html');
  if (!existsSync(f)) continue;
  const h = readFileSync(f, 'utf8');
  if (!head) head = h.slice(0, h.indexOf('<h1>'));
  const main = h.slice(h.indexOf('<main>'), h.indexOf('</main>') + 7);
  body += `<h2>${title}</h2>${main}`;
}
head = head.replace(/<title>.*<\/title>/, '<title>테스트 캡처 모음</title>');
writeFileSync(join(OUT, 'all.html'), `${head}<style>h2{font-size:17px;margin:24px 0 8px}main{margin-bottom:8px}</style><h1>테스트 캡처 모음</h1>${body}</html>`);
console.log('→', join(OUT, 'all.html'));
