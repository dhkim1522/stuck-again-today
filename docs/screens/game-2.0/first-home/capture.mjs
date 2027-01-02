// 저장소 루트에서 node docs/screens/game-2.0/first-home/capture.mjs
import { copyFile, mkdir, mkdtemp, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = join(root, 'out');
await mkdir(out, { recursive: true });
const temp = await mkdtemp(join(out, 'first-home-'));
const dist = join(temp, 'game');
await build({ root, mode: 'chapters', logLevel: 'error', build: { outDir: dist } });
const assets = join(dist, 'assets');
const files = await readdir(assets);
// 장면 이름 → 그 장면이 나오는 검사 판. 이사 첫날은 제품에 자리가 없어 빠진다
const scenes = {
  homeNight: 'day-19', wakeMorning: 'clear-morning-spring', homeDay: 'day-14', homeDayWinter: 'day-14-winter',
  homeDayCloudy: 'day-14-rain', homeDayCloudyWinter: 'day-14-snow', homeDusk: 'dusk-1750', homeDuskWinter: 'dusk-1650-winter',
  homeNightWinter: 'day-1740-winter', wakeMorningWinter: 'snow-morning', wakeMorningRain: 'rain-morning',
  wakeMorningRainWinter: 'rain-morning-winter',
};
for (const scene of Object.keys(scenes)) {
  const matches = files.filter(name => name.startsWith(scene + '-') && name.endsWith('.png'));
  if (matches.length !== 1) throw Error(scene + ' 파일 수 ' + matches.length);
  await copyFile(join(here, scene + '.png'), join(assets, matches[0]));
}
// 제품 및 공통 테스트를 수정하지 않고 임시 빌드의 PNG만 교체한다.
execFileSync(process.execPath, ['tests/chapter-home-scenes-check.mjs', Object.values(scenes).join(',')], {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, TMPDIR: temp, TEST_BUILD: dist, HOME_SCENES_RECORD: '0',
    HOME_SCENES_SIZES: 'both', HOME_SCENES_SHOTS: join(here, 'captures') },
});
