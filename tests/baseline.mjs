// 바탕 점검: 테스트 + 빌드 + 주요 화면 캡처를 한 번에.
//
//   export PATH="/c/Program Files/nodejs:$PATH"
//   node tests/baseline.mjs            # 전체 (vitest, build, 캡처)
//   node tests/baseline.mjs --quick    # 이미 빌드했으면 캡처만
//   node tests/baseline.mjs --no-shots # 테스트·빌드만
//
// 결과: tests/out/baseline/*.png 와 tests/out/baseline/index.html (그림이 박힌 모음, 아티팩트로 올리기 좋음).
// tests/out/ 은 올리지 않는다(.gitignore). 콘솔 오류가 있으면 표시하고 종료 코드 1.

import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { gallery, launch, startPreview } from './lib/chrome.mjs';

const args = process.argv.slice(2);
const quick = args.includes('--quick');
const noShots = args.includes('--no-shots');
const OUT = join(import.meta.dirname, 'out', 'baseline');
let failed = false;

function run(cmd, label) {
  console.log(`\n== ${label}`);
  try {
    const out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
    console.log(out.split('\n').filter((l) => /Test Files|Tests |built in|error/i.test(l)).join('\n'));
  } catch (e) {
    failed = true;
    console.log(`실패: ${label}\n${String(e.stdout ?? '').slice(-1500)}${String(e.stderr ?? '').slice(-800)}`);
  }
}

if (!quick) {
  run('npx vitest run', '테스트 (vitest)');
  run('npm run build', '빌드 (체크포인트 + tsc + vite)');
}

// [이름, 주소 끝, 설명]
export const SCREENS = [
  ['01-start', '#start', '처음 시작 (이름 입력)'],
  ['02-morning', '#0705-still', '첫날 아침 07:05 이불 속'],
  ['03-subway', '#0730-still', '07:30 지하철'],
  ['04-desk', '#1410-still', '장중 14:10 회사'],
  ['05-phone-list', '#1410-open-hold-still', '폰 열기: 내 주식 탭 (종목 셋을 사 둠)'],
  ['06-stock-detail', '#1410-open-hold-s0-still', '종목 화면'],
  ['07-order', '#1410-open-hold-s0-buy-still', '매수 주문'],
  ['08-discover', '#1410-open-hold-discover-still', '발견 탭'],
  ['09-news', '#1410-open-hold-news-still', '뉴스 탭'],
  ['10-note', '#1410-d3-hold-note-home-still', '수첩 가계부 칸 (3거래일 뒤)'],
  ['10b-goal', '#1410-d3-hold-note-goal-still', '수첩 목표 칸 (3거래일 뒤)'],
  ['11-settle', '#2030-d1-hold-still', '20시 결산'],
  ['12-night-home', '#2130-d1-still', '밤의 집'],
  ['13-fork', '#0805-d1-rich-still', '갈림길 카드: 투룸으로 이사할까?'],
  ['14-tworoom-night', '#2130-d1-moved-still', '투룸 집 (밤)'],
  ['15-back', '#0930-d4-back-still', '돌아왔을 때 요약'],
  ['16-set-test', '#1100-d1-set-test-still', '설정: 테스트 탭'],
  ['17-set-game', '#1100-d1-set-game-still', '설정: 게임 탭'],
  ['18-set-sound', '#1100-d1-set-sound-still', '설정: 소리 탭'],
  ['19-logout', '#1100-d1-logout-still', '설정: 기록 탭의 로그아웃 확인'],
  ['20-fast', '#1100-d1-x60-still', '테스트로 60x 감는 중 딱지'],
];

if (!noShots) {
  const srv = await startPreview(4180);
  const chrome = await launch();
  const items = [];
  try {
    for (const [name, hash, note] of SCREENS) {
      await chrome.goto(`${srv.base}${hash}`, 1500);
      const file = join(OUT, `${name}.png`);
      await chrome.shot(file);
      const text = (await chrome.text()).replace(/\s+/g, ' ').slice(0, 90);
      items.push({ file, title: `${name} ${hash}`, note: `${note}<br><small>${text}</small>` });
    }
    const errs = chrome.logs.filter((l) => /^(error|EXCEPTION)/.test(l));
    if (errs.length) {
      failed = true;
      console.log('\n콘솔 오류:\n' + errs.slice(0, 10).join('\n'));
    }
    gallery(items, join(OUT, 'index.html'), '바탕 점검 캡처');
    console.log(`\n캡처 ${items.length}장 → ${OUT}`);
  } finally {
    chrome.close();
    srv.stop();
  }
}
process.exit(failed ? 1 : 0);
