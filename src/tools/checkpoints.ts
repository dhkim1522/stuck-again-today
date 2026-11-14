// 배포할 때 "날짜별 아침 시장 상태"를 미리 계산해 함께 넣는다. 늦게 시작한 플레이어가 세계 첫날부터 다시 계산하지 않게.
// npm run build가 먼저 부른다. 결과: src/generated/checkpoints.json (저장소에는 올리지 않는다)
// 사용: npx tsx src/tools/checkpoints.ts [날짜=오늘]   (그 날짜까지 20거래일마다, 그중 마지막 셋만 넣는다)
// 새로 시작하는 사람은 오늘 근처만 있으면 되고, 이미 하던 사람은 브라우저에 남겨 둔 아침 상태(src/ui/game.ts)를 쓴다.

import fs from 'node:fs';
import path from 'node:path';
import { TIME } from '../data/time.ts';
import { CHECKPOINT_EVERY, dataFingerprint } from '../engine/checkpoints.ts';
import { playerStart } from '../engine/clock.ts';
import { createEventSource } from '../engine/events.ts';
import { World } from '../engine/world.ts';

const today = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const world = new World({ seed: TIME.worldSeed, events: createEventSource() });
const upTo = playerStart(world.calendar, today).day;
const t0 = Date.now();
const list = [];
for (let n = CHECKPOINT_EVERY; n <= upTo; n += CHECKPOINT_EVERY) list.push(world.checkpoint(n));
const out = { fingerprint: dataFingerprint(TIME.worldSeed), upTo: world.calendar.dateOf(upTo), list: list.slice(-3) };
const file = path.join(import.meta.dirname, '..', 'generated', 'checkpoints.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(out));
console.log(`아침 상태 ${out.list.length}개 (${today}까지, ${((Date.now() - t0) / 1000).toFixed(1)}초) → ${path.relative(process.cwd(), file)} ${(fs.statSync(file).size / 1024).toFixed(0)}KB`);
