import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { findUiStandards } from './lib/ui-standards.mjs';

const script = fileURLToPath(new URL('./ui-standards-check.mjs', import.meta.url));
const fixtures = [];
const hasGit = spawnSync('git', ['--version']).status === 0;

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'stuck-ui-standards-'));
  fixtures.push(directory);
  return directory;
}

function write(root, path, content) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function git(cwd, ...args) {
  return execFileSync('git', ['-c', 'user.name=UI Test', '-c', 'user.email=ui@example.test',
    '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
}

function run(cwd, ...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
}

afterEach(() => {
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('UI 디자인 검사', () => {
  it('JSX의 공통 클래스 우회와 설명 후보를 실제 코드 위치에서 읽는다', () => {
    const source = [
      'const sourceExample = `<button className="btn" />`;',
      'export const View = () => <Panel>',
      '  <button className={selected',
      '    ? "row " + "go"',
      '    : `btn-${id}`}>닫기</button>',
      '  <section role={"alertdialog"}>확인</section>',
      '  <ActionButton className={`custom-${mode} ui-action`}>다음</ActionButton>',
      '  <ActionButton aria-label="주식 화면 닫기 방법을 소리로 안내해요.">닫기</ActionButton>',
      '  <div className="sr-only"><p>화면 읽기 도움을 여기에 넣어요.</p></div>',
      '  <p style={{ fontSize: 21, color: "red" }}>여기에서 지난 기록을 확인할 수 있어요.</p>',
      '  <p role="status">진행을 저장하지 못했어요. 다시 확인해 주세요.</p>',
      '  <EmptyState title="지난 기록 없음" text="여기에서 이전 게임 기록을 볼 수 있어요." />',
      '</Panel>;',
    ].join('\n');

    const findings = findUiStandards(source, 'src/ui/Example.tsx');
    const failures = findings.filter(({ level }) => level === '실패');
    expect(failures.map(({ line, message }) => [line, message])).toEqual([
      [4, expect.stringContaining('“go”')],
      [7, expect.stringContaining('“ui-action”')],
    ]);
    expect(findings.filter(({ level }) => level === '검토').map(({ line, message }) => [line, message])).toEqual([
      [6, expect.stringContaining('<section>')],
      [10, expect.stringContaining('fontSize: 21')],
      [10, expect.stringContaining('color: red')],
      [10, expect.stringContaining('지난 기록을 확인할 수 있어요')],
      [12, expect.stringContaining('이전 게임 기록을 볼 수 있어요')],
    ]);
  });

  it('컬러 토큰과 일반 레이아웃은 통과시키고 직접 스타일과 폰트 선언을 찾는다', () => {
    const source = [
      '/* .example { color: #abc; font-size: 48px } */',
      '.asset { background-image: url("sprite.svg#abc"); }',
      '.item { color: var(--ink); width: 240px; line-height: 22px; }',
      '.item:disabled { background: transparent; }',
      '.item:hover { background: red; background-image: linear-gradient(#abcd, var(--bg)); }',
      '.item { font-size: clamp(var(--reading-item), 3vw, 22px); }',
    ].join('\n');

    const findings = findUiStandards(source, 'src/ui/example.css');
    expect(findings.map(({ level, line, message }) => [level, line, message])).toEqual([
      ['검토', 5, expect.stringContaining('background: red')],
      ['검토', 5, expect.stringContaining('linear-gradient(#abcd, var(--bg))')],
      ['검토', 6, expect.stringContaining('font-size: clamp(')],
    ]);
  });

  it('데이터에서는 표시되는 안내 문장만 검토에 올린다', () => {
    const guide = [
      'export const FIRST_DAY = [{',
      '  when: "조건을 정할 때 쓰는 개발 메모입니다.",',
      '  text: "오른쪽 위의 메뉴를 눌러 설정을 열어요.",',
      '  until: "안내를 넘어가는 조건을 설명해요.",',
      '}];',
      'export const OPENING = [{ lines: ["오늘도 회사에 일찍 갔다."] }];',
    ].join('\n');

    const findings = findUiStandards(guide, 'src/data/guide.ts');
    expect(findings.map(({ level, line, message }) => [level, line, message])).toEqual([
      ['검토', 3, expect.stringContaining('메뉴를 눌러 설정을 열어요')],
    ]);
  });

  it.skipIf(!hasGit)('기준부터 커밋·스테이징·미추적 변경을 살피고 같은 항목이 추가된 줄을 가리킨다', () => {
    const root = fixture();
    git(root, 'init', '--quiet');
    write(root, 'src/ui/Legacy.tsx', 'export const Legacy = () => <div className="btn" />;\n');
    write(root, 'src/ui/legacy.css', '.old { font-size: 18px; display: block; }\n');
    git(root, 'add', 'src');
    git(root, 'commit', '--quiet', '--no-verify', '-m', 'baseline');
    git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');

    write(root, 'src/ui/committed.css', '.new { color: #fff; }\n');
    git(root, 'add', 'src/ui/committed.css');
    git(root, 'commit', '--quiet', '--no-verify', '-m', 'committed CSS');
    write(root, 'src/ui/Staged.tsx', 'export const Staged = () => <dialog />;\n');
    git(root, 'add', 'src/ui/Staged.tsx');
    write(root, 'src/ui/legacy.css', '.old { font-size: 18px; display: grid; }\n');
    write(root, 'src/ui/Legacy.tsx', [
      'export const Fresh = () => <div className="btn" />;',
      'export const Legacy = () => <div className="btn" />;',
    ].join('\n') + '\n');
    write(root, 'src/ui/New View.tsx', 'export const Fresh = () => <p>새로운 화면을 여는 방법이에요.</p>;\n');
    write(root, 'src/ui/Example.test.tsx', 'export const Example = () => <button className="btn" />;\n');
    write(root, 'src/data/guide.ts', 'export const GUIDE = { text: "설정을 열어 소리의 크기를 확인해요." };\n');
    write(root, 'src/data/lifeStory.ts', 'export const STORY = { text: "장면이 지난 뒤 새 일이 시작됐다." };\n');

    const result = run(root);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('src/ui/Legacy.tsx:1 [실패]');
    expect(result.stdout).toContain('src/ui/committed.css:1 [검토]');
    expect(result.stdout).toContain('src/ui/Staged.tsx:1 [검토]');
    expect(result.stdout).toContain('src/ui/New View.tsx:1 [검토]');
    expect(result.stdout).toContain('src/data/guide.ts:1 [검토]');
    for (const omitted of ['src/ui/Legacy.tsx:2', 'legacy.css:', 'Example.test.tsx', 'lifeStory.ts']) {
      expect(result.stdout).not.toContain(omitted);
    }

    write(root, 'src/ui/Legacy.tsx', 'export const Legacy = () => <div className="btn" />;\n');
    const explicit = run(root, '--base', 'HEAD');
    expect(explicit.stderr).toBe('');
    expect(explicit.status).toBe(0);
    expect(explicit.stdout).toContain('실패 0건 · 검토 3건 (HEAD)');
    expect(explicit.stdout).not.toContain('committed.css:');
  });

  it('기본 Git 기준이 없으면 레이아웃 검사를 위한 선택 실행만 건너뛴다', () => {
    const root = fixture();
    expect(run(root, '--if-base-available').status).toBe(0);
    if (!hasGit) return;
    git(root, 'init', '--quiet');
    const optional = run(root, '--if-base-available');
    expect(optional.status).toBe(0);
    expect(optional.stdout).toContain('UI 디자인 검사 생략');
    const explicit = run(root, '--if-base-available', '--base', 'missing-ref');
    expect(explicit.status).toBe(2);
    expect(explicit.stderr).toContain('missing-ref');
  });
});
