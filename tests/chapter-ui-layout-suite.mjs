import { spawnSync } from 'node:child_process';

const checks = [
  { title: '주요 화면 · 320×568 / 390×844', script: 'chapter-ui-layout-check.mjs' },
  { title: '상단 알림·빈 목록·분봉 선택', script: 'chapter-ui-polish-check.mjs' },
  { title: '오늘의 결산과 복귀 요약', script: 'chapter-settlement-focus-check.mjs' },
  { title: '생활 선택부터 엔딩 · 320×568', script: 'blind-date-life-play.mjs', route: 'A', width: '320' },
  { title: '비용 부족과 대체 선택 · 320×568', script: 'blind-date-life-play.mjs', route: 'D', width: '320' },
  { title: '생활 선택부터 엔딩 · 390×844', script: 'blind-date-life-play.mjs', route: 'A', width: '390' },
];

const failures = [];
for (const { title, script, route, width } of checks) {
  console.log(`\n[UI 검수] ${title}`);
  const args = [`tests/${script}`];
  const env = { ...process.env };
  if (route) {
    args.push(route);
    env.STORY_BUILD ??= 'out/chapters';
    env.STORY_WIDTH = width;
  }
  const { error, signal, status } = spawnSync(process.execPath, args, { env, stdio: 'inherit' });
  if (status !== 0) failures.push(`${title} (${error?.message ?? signal ?? status})`);
}

if (failures.length) {
  console.error(`\n실패한 UI 검사\n${failures.join('\n')}`);
  process.exitCode = 1;
}
