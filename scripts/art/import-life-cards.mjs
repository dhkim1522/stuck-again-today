// 생활 카드 수채화 들이기: npm run art:cards [-- 카드 id ...] [--except 카드 id,카드 id] [--from 폴더] [--titles 대본.md]
// art-inbox/cards2/<카드 id>.png(ImageGen 원화, 커밋하지 않음)를 크기와 형식만 바꿔 src/assets/events/cards/<카드 id>.webp로 넣고,
// 원화 SHA-256을 기록(docs/art/v2-1/life-cards.md)과 그림 출처 목록(tests/fixtures/art/provenance.json)에 더한다.
// 같은 카드를 다시 넣으면 파일·기록 줄·출처 항목을 바꾼다. 코드는 고치지 않아도 된다(src/ui/lifeCardArt.ts가 파일을 찾는다).
// 카드 id를 주지 않으면 art-inbox/cards2의 PNG 가운데 카드 이름인 것을 모두 넣는다(같은 폴더의 N1-2 같은 다른 원화는 건너뛴다).
// art-inbox/cards, cards-redo는 쓰지 않는 예전 원화라 보지 않는다.
// --from final28: art-inbox/cards2 아래의 그 폴더에서 원화를 읽는다(예: 55·67세 카드 28장).
// --titles <대본.md>: 데이터 파일에 아직 없는 카드는 대본의 카드 목록 표(| # | `id` | 나이 | 갈래 | 제목 | …)에서 제목을 읽는다.
//   카드 데이터가 다른 가지에서 들어오는 중일 때만 쓴다. 대본에도 없는 이름이면 넣지 않는다.
// 넣은 뒤 실제 화면 캡처(CAPTURE, 기본 docs/screens/game-2.0/life-cards/cards-390.jpg)를 남기고 `npm run test:assets`를 돌린다.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? { at, value: args[at + 1] ?? '' } : undefined;
};
const from = option('--from');
const titles = option('--titles');
const inbox = join(root, 'art-inbox/cards2', from?.value ?? '');
const record = 'docs/art/v2-1/life-cards.md';
const provenance = 'tests/fixtures/art/provenance.json';
const review = 'handoff/features/v2-1-art-1.md';
const capture = process.env.CAPTURE ?? 'docs/screens/game-2.0/life-cards/cards-390.jpg';
const rights = 'OpenAI 내장 ImageGen으로 제작한 프로젝트 원화. 외부 이미지와 상표를 사용하지 않았다.';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// 카드 이름표와 제목은 데이터 파일에서 읽는다. 없는 이름의 원화는 넣지 않는다
const data = readFileSync(join(root, 'src/data/lifeCardsV3.ts'), 'utf8');
const cards = new Map([...data.matchAll(/\n {4}id: '([a-z0-9-]+)',[\s\S]*?\n {4}title: '([^']+)'/g)].map(m => [m[1], m[2]]));
if (titles) {
  const script = readFileSync(resolve(titles.value), 'utf8');
  for (const m of script.matchAll(/^\| \d+ \| `([a-z0-9-]+)` \| [^|]+ \| [^|]+ \| ([^|]+?) \|/gm)) if (!cards.has(m[1])) cards.set(m[1], m[2]);
}

// --except a,b: 교체본을 기다리는 카드처럼 이번에 넣지 않을 카드
const exceptOption = option('--except');
const except = new Set((exceptOption?.value ?? '').split(',').filter(Boolean));
const taken = new Set([exceptOption, from, titles].filter(Boolean).flatMap(o => [o.at, o.at + 1]));
const wanted = args.filter((_, i) => !taken.has(i));
const found = readdirSync(inbox).filter(name => name.endsWith('.png')).map(name => name.slice(0, -4)).sort();
const ids = (wanted.length ? wanted : found.filter(id => cards.has(id))).filter(id => !except.has(id));
if (except.size) console.log(`이번에 넣지 않음: ${[...except].join(', ')}`);
const skipped = wanted.length ? [] : found.filter(id => !cards.has(id));
if (skipped.length) console.log(`카드 이름이 아니라 건너뜀: ${skipped.join(', ')}`);
if (!ids.length) throw new Error(`${inbox}에 넣을 PNG가 없습니다`);

const rows = [];
for (const id of ids) {
  if (!cards.has(id)) throw new Error(`${id}: src/data/lifeCardsV3.ts${titles ? '와 대본' : ''}에 없는 카드 이름입니다`);
  const input = readFileSync(join(inbox, `${id}.png`));
  const meta = await sharp(input).metadata();
  // 내용은 고치거나 덧그리지 않는다. 900×400에 맞춰 줄이고(cover) 알파를 뺀 뒤 WebP로 저장한다
  const output = await sharp(input)
    .resize(900, 400, { fit: 'cover', position: 'centre', kernel: 'lanczos3' })
    .removeAlpha()
    .webp({ quality: 90, effort: 6, smartSubsample: true })
    .toBuffer();
  const asset = `src/assets/events/cards/${id}.webp`;
  mkdirSync(dirname(join(root, asset)), { recursive: true });
  writeFileSync(join(root, asset), output);
  rows.push({ id, title: cards.get(id), original: sha256(input), size: `${meta.width}×${meta.height}`, asset, sha: sha256(output), bytes: output.length });
}

// 기록 문서: 카드 이름 순서의 표 한 줄씩. 같은 카드의 줄은 바꾼다
const header = `# 생활 카드 수채화

- OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#생활-카드-70장)의 「생활 카드 70장」 표와 [55·67세 카드 28장](../../game-2.0/revamp/6-art-briefs.md#5567세-생활-카드-28장-2026-12-26) 표, [45세 카드 8장](../../game-2.0/revamp/6-art-briefs.md#45세-생활-카드-8장-2026-12-26) 표다. 원본 PNG는 \`art-inbox/cards2/<카드 id>.png\`(28장은 \`art-inbox/cards2/final28/\`, 45세 8장은 \`art-inbox/cards2/final45/\`)에 두고 저장소에 넣지 않는다.
- 변환은 [\`npm run art:cards\`](../../../scripts/art/import-life-cards.mjs)다. 내용은 고치거나 덧그리지 않았다. sharp(libvips) \`lanczos3\`로 900×400에 맞춰(cover) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다.
- 연결: [\`lifeCardArt\`](../../../src/ui/lifeCardArt.ts)가 \`src/assets/events/cards/<카드 id>.webp\`가 있으면 그 그림을, 없으면 빌려 쓰는 수채화나 도트 그림을 쓴다. 그림 설명 글(alt)은 카드의 \`draw\`다. 카드 추첨·글·선택·기록은 바꾸지 않는다.
- 확인: 실제 카드 화면 [390](../../screens/game-2.0/life-cards/cards-390.jpg)·[320](../../screens/game-2.0/life-cards/cards-320.jpg), 55·67세 28장은 카드 크기로 나란히 놓은 [확인 시트](../../screens/game-2.0/life-cards/cards-late28-390.jpg)(카드 데이터가 합쳐지기 전이라 실제 카드 화면이 아니다), 45세 8장은 실제 카드 화면 [390](../../screens/game-2.0/life-cards/cards-age45-390.jpg)·[320](../../screens/game-2.0/life-cards/cards-age45-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md). 다시 찍는 법은 \`tests/life-cards-v3-check.mjs\`(자기 그림 카드는 \`own-watercolor\`, \`follow-up\` 경우, 45세 8장은 \`age45-\`로 시작하는 경우).

| 카드 | 제목 | 원본 | 원본 SHA-256 | 파일 |
|---|---|---|---|---|
`;
const recordPath = join(root, record);
const lines = new Map();
if (existsSync(recordPath)) {
  for (const line of readFileSync(recordPath, 'utf8').split('\n')) {
    const m = line.match(/^\| `([a-z0-9-]+)` \|/);
    if (m) lines.set(m[1], line);
  }
}
for (const row of rows) {
  lines.set(row.id, `| \`${row.id}\` | ${row.title} | ${row.size} | \`${row.original}\` | \`cards/${row.id}.webp\` (${row.bytes.toLocaleString('en-US')}바이트) |`);
}
writeFileSync(recordPath, header + [...lines.keys()].sort().map(id => lines.get(id)).join('\n') + '\n');

// 그림 출처 목록: 카드마다 한 항목. 같은 파일을 가리키는 항목은 바꾼다
const entries = JSON.parse(readFileSync(join(root, provenance), 'utf8'));
for (const row of rows) {
  const entry = { kind: 'scene', method: 'ImageGen', source: record, rights, review, capture, originalSha256: row.original, assets: { [row.asset]: row.sha } };
  const at = entries.findIndex(item => item.assets && row.asset in item.assets);
  if (at >= 0) entries[at] = entry;
  else entries.push(entry);
}
writeFileSync(join(root, provenance), JSON.stringify(entries, null, 2) + '\n');

for (const row of rows) console.log(`${row.id}\t${row.size} → 900×400\t${row.bytes}바이트\t${row.original}`);
console.log(`${rows.length}장 넣음.`);
// 출처 목록의 capture는 실제로 있어야 test:assets가 통과한다. 아래 순서로 찍어 그 자리에 둔다
if (!existsSync(join(root, capture))) {
  console.log(`실제 화면 캡처가 아직 없다: ${capture}
  npm run build:chapters
  LIFE_WIDTH=390 LIFE_CASES=own-watercolor,follow-up,dot-choice node tests/life-cards-v3-check.mjs
  LIFE_WIDTH=320 LIFE_CASES=own-watercolor,follow-up,dot-choice node tests/life-cards-v3-check.mjs
  out/life-cards-v3/<너비>/의 캡처를 ${capture}(와 같은 폴더의 cards-320.jpg)로 모은 뒤 npm run test:assets`);
}
