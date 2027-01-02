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
for (const scene of ['homeNight', 'wakeMorning']) {
  const matches = files.filter(name => name.startsWith(scene + '-') && name.endsWith('.png'));
  if (matches.length !== 1) throw Error(scene + ' 파일 수 ' + matches.length);
  await copyFile(join(here, scene + '.png'), join(assets, matches[0]));
}
// 제품 및 공통 테스트를 수정하지 않고 임시 빌드의 두 PNG만 교체한다.
execFileSync(process.execPath, ['tests/chapter-home-scenes-check.mjs', 'day-19,clear-morning-spring'], {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, TMPDIR: temp, TEST_BUILD: dist, HOME_SCENES_RECORD: '0',
    HOME_SCENES_SIZES: 'both', HOME_SCENES_SHOTS: join(here, 'captures') },
});
