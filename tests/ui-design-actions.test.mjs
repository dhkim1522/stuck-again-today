import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import { parseSync, Visitor } from 'vite';
import { describe, expect, it } from 'vitest';
import { readExports } from '../scripts/policy/ui-scan.mjs';
import { uiComponentModules } from '../scripts/policy/ui-registry.mjs';

const root = new URL('../', import.meta.url);
const ui = 'src/ui/';
const read = file => readFileSync(new URL(file, root), 'utf8');
const readJson = file => JSON.parse(read(file));
const actions = readJson('docs/design-system/actions.json');
const catalog = 'tests/design/catalog.tsx';

// 여러 이름으로 같은 호출부에 들어가는 경로와 플레이 중 확인해야 할 상태를 지킨다.
const requiredScenarios = {
  wardrobe: {
    routes: ['새 게임', '내 정보', '상점에서 내 모습 열기'],
    states: ['기본', '선택', '초점', '비활성'],
  },
  confirmation: {
    routes: ['새로 시작', '게임 나가기', '퇴사', '구판 로그아웃', '구판 친구 끊기', '구판 친구 차단'],
    states: ['기본', '초점', '비활성', '처리 중', '오류'],
  },
  'stock-detail': {
    routes: ['내 주식', '발견', '기사 관련 종목'],
    states: ['기본', '보유', '미보유', '주문'],
  },
  article: {
    routes: ['속보', '뉴스에서 다시 읽기', '지난 소식'],
    states: ['기본', '긴 본문', '초점'],
  },
  'article-row': {
    routes: ['뉴스', '종목', '지난 소식', '기업 발표'],
    states: ['기본', '초점'],
  },
  'life-choice-dialog': {
    routes: ['생활 카드', '소개팅', '면접과 채용 제안', '자산 갈림길'],
    states: ['기본', '비활성', '초점', '후속 질문', '지난 선택'],
  },
  'life-choice': {
    routes: ['생활 카드', '소개팅'],
    states: ['기본', '비활성', '초점'],
  },
  shift: {
    routes: ['대리운전', '가게 마감'],
    states: ['시작', '시간 경과', '퇴근'],
  },
  receipt: {
    routes: ['대리운전 종료', '가게 마감 종료'],
    states: ['기본', '확인'],
  },
};

function jsxReferences(file, source = read(file)) {
  const { program, errors } = parseSync(file, source);
  expect(errors, file).toEqual([]);
  const imports = new Map();
  const styles = new Set();
  for (const declaration of program.body) {
    if (declaration.type !== 'ImportDeclaration' || declaration.importKind === 'type') continue;
    const specifier = declaration.source.value;
    if (!specifier.startsWith('.')) continue;
    const path = posix.join(posix.dirname(file), specifier);
    if (path.endsWith('.css')) styles.add(path);
    for (const binding of declaration.specifiers) {
      if (binding.type === 'ImportNamespaceSpecifier') {
        imports.set(binding.local.name, { path, namespace: true });
      } else if (binding.type === 'ImportSpecifier' && binding.importKind !== 'type') {
        imports.set(binding.local.name, { path, name: binding.imported.name });
      }
    }
  }

  const references = new Set();
  new Visitor({
    JSXOpeningElement({ name: tag }) {
      let binding;
      let name;
      if (tag.type === 'JSXIdentifier') {
        binding = imports.get(tag.name);
        name = binding?.name;
      } else if (tag.type === 'JSXMemberExpression' && tag.object.type === 'JSXIdentifier') {
        binding = imports.get(tag.object.name);
        if (binding?.namespace) name = tag.property.name;
      }
      if (name) references.add(componentKey(binding.path, name));
    },
  }).visit(program);
  return { references, styles };
}

function componentKey(path, name) {
  return `${path.replace(/\.tsx?$/, '')}#${name}`;
}

function expectText(value, context) {
  expect(typeof value, context).toBe('string');
  expect(value, context).not.toBe('');
  expect(value, context).toBe(value.trim());
}

function expectUniqueTextList(values, context) {
  expect(Array.isArray(values), context).toBe(true);
  expect(values.length, context).toBeGreaterThan(0);
  for (const value of values) expectText(value, context);
  expect(new Set(values).size, context).toBe(values.length);
}

describe('같은 행동의 호출부 등록', () => {
  it('행동마다 부품과 진입 경로·검수 상태·허용 차이가 빠짐없이 등록되어 있다', () => {
    expect(Array.isArray(actions)).toBe(true);
    expect(new Set(actions.map(action => action.id)).size).toBe(actions.length);
    expect(new Set(actions.map(action => `${action.source}#${action.component}`)).size).toBe(actions.length);
    expect(actions.map(action => action.id)).toEqual(expect.arrayContaining(Object.keys(requiredScenarios)));

    for (const action of actions) {
      const { id, title, component, source, routes, states, differences } = action;
      expect(id).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
      expectText(title, id);
      expect(component, id).toMatch(/^[A-Z]\w*$/);
      expect(source, id).toMatch(/^[\w-]+\.tsx$/);
      expect(readExports(read(ui + source)).has(component), `${id}: ${source} 내보내기`).toBe(true);
      expect(routes, id).toEqual(expect.any(Object));
      expect(Array.isArray(routes), id).toBe(false);
      expectUniqueTextList(Object.keys(routes), `${id} 진입 경로`);
      for (const path of Object.values(routes)) expect(path, id).toMatch(/^[\w-]+\.tsx$/);
      expectUniqueTextList(states, `${id} 검수 상태`);
      expectUniqueTextList(differences, `${id} 허용 차이`);
      if (Object.hasOwn(requiredScenarios, id)) {
        expect(Object.keys(routes), id).toEqual(expect.arrayContaining(requiredScenarios[id].routes));
        expect(states, id).toEqual(expect.arrayContaining(requiredScenarios[id].states));
      }
    }
  });

  it('실제 부품을 import하여 JSX로 사용하는 파일의 집합과 일치하고 여러 곳에서 쓰는 화면 부품을 빠짐없이 등록한다', () => {
    const files = readdirSync(new URL(ui, root)).filter(name => name.endsWith('.tsx') && !name.endsWith('.test.tsx'));
    const references = new Map(files.map(file => [file, jsxReferences(ui + file).references]));
    for (const action of actions) {
      const key = componentKey(ui + action.source, action.component);
      const callers = files.filter(file => references.get(file).has(key));
      expect(new Set(Object.values(action.routes)), `${action.id}: ${key} 실제 호출 파일`).toEqual(new Set(callers));
    }

    const registered = new Set(actions.map(action => componentKey(ui + action.source, action.component)));
    const chrome = new Set(['UiChrome.tsx', 'BackButton.tsx', 'art.tsx']);
    const missing = [];
    for (const file of files.filter(file => !chrome.has(file))) {
      for (const name of readExports(read(ui + file))) {
        const key = componentKey(ui + file, name);
        const callers = files.filter(caller => caller !== file && references.get(caller).has(key));
        if (callers.length > 1 && !registered.has(key)) missing.push(`${key} ← ${callers.join(', ')}`);
      }
    }
    expect(missing, '행동 목록에 빠진 공통 화면 부품').toEqual([]);
  });

  it('주석, 문자열, 다른 소스의 같은 이름은 등록된 호출로 인정하지 않는다', () => {
    const { references } = jsxReferences('src/ui/View.tsx', `
      import { ArticleRow } from './ArticleRow';
      import { ArticleRow as Other } from './Other';
      import * as Shared from './UiChrome';
      import type { TabButton } from './UiChrome';
      export const view = () => <>
        {'<ArticleRow />'}
        {/* <ArticleRow /> */}
        <Other />
        <Shared.TabBar />
        <TabButton />
      </>;
    `);
    expect(references).toEqual(new Set(['src/ui/Other#ArticleRow', 'src/ui/UiChrome#TabBar']));
  });
});

describe('공통 부품 카탈로그', () => {
  it('레지스트리의 부품과 실제 게임 CSS를 참조한다', () => {
    const { references, styles } = jsxReferences(catalog);
    for (const [file, components] of Object.entries(uiComponentModules)) {
      for (const component of Object.keys(components)) {
        const key = componentKey(ui + file, component);
        if (component === 'ConfirmationPanel') {
          expect(jsxReferences(ui + 'ConfirmationDialog.tsx').references.has(key), key).toBe(true);
        } else {
          expect(references.has(key), key).toBe(true);
        }
      }
    }
    for (const name of ['style.css', 'console-ui.css', 'chapter-more.css', 'settings.css', 'reading-layout.css']) {
      expect(styles.has(ui + name), name).toBe(true);
    }
  });
});

const approvalComment = /^https:\/\/github\.com\/dhkim1522\/stuck-again-today\/(?:issues\/[1-9]\d*#issuecomment-[1-9]\d*|pull\/[1-9]\d*#(?:issuecomment-|discussion_r|pullrequestreview-)[1-9]\d*)$/;
const approvalRecord = /^(handoff\/features\/[a-z0-9-]+\.md)#([^#\s]+)$/;
const approvalEvidence = /^\s*(?:[-*]\s+)?사용자 승인 근거\s+\S.*$/m;

function sectionSlug(heading) {
  return heading.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
}

function readApprovalEvidence(reason, readFile = read) {
  if (approvalComment.test(reason)) return true;
  const match = reason.match(approvalRecord);
  if (!match) return false;
  const [, path, anchor] = match;
  const document = readFile(path);
  const headings = [...document.matchAll(/^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/gm)];
  const start = headings.findIndex(([, , title]) => sectionSlug(title) === decodeURIComponent(anchor));
  if (start === -1) return false;
  const heading = headings[start];
  const end = headings.slice(start + 1).find(next => next[1].length <= heading[1].length);
  return approvalEvidence.test(document.slice(heading.index + heading[0].length, end?.index));
}

describe('시각 차이 승인', () => {
  it('화면 조건과 전후 SHA-256, 근거가 있는 개별 차이만 등록한다', () => {
    const data = readJson('docs/design-system/visual-approvals.json');
    expect(Object.keys(data)).toEqual(['approvals']);
    expect(Array.isArray(data.approvals)).toBe(true);
    const entries = new Set();
    for (const approval of data.approvals) {
      const { id, before, after, reason } = approval;
      expect(Object.keys(approval).sort()).toEqual(['after', 'before', 'id', 'reason']);
      expect(id).toMatch(/^(320x568|390x844)-(default|large)\/[a-z0-9-]+$/);
      for (const hash of [before, after]) expect(hash, id).toMatch(/^[a-f0-9]{64}$/);
      expect(before, id).not.toBe(after);
      expectText(reason, id);
      expect(readApprovalEvidence(reason), `${id}: 사용자 승인 근거 ${reason}`).toBe(true);
      const key = `${id}:${before}:${after}`;
      expect(entries.has(key), key).toBe(false);
      entries.add(key);
    }
  });

  it('사용자 승인 기록의 내용과 실제 섹션 또는 저장소 댓글 주소가 필요하다', () => {
    const base = 'https://github.com/dhkim1522/stuck-again-today';
    expect(readApprovalEvidence(base + '/pull/123#issuecomment-456')).toBe(true);
    expect(readApprovalEvidence(base + '/issues/123#issuecomment-456')).toBe(true);
    expect(readApprovalEvidence(base + '/pull/123')).toBe(false);
    expect(readApprovalEvidence('https://github.com/other/repo/pull/123#issuecomment-456')).toBe(false);
    const document = [
      '# 비교 결과',
      '## 확인',
      '사용자 승인 근거 두 화면 크기에서 확인 창의 변경안을 승인했다.',
      '## 나가기',
      '아직 검수 중이다.',
    ].join('\n');
    const path = 'handoff/features/example.md';
    const readFixture = file => {
      expect(file).toBe(path);
      return document;
    };
    expect(readApprovalEvidence(path + '#확인', readFixture)).toBe(true);
    expect(readApprovalEvidence(path + '#%ED%99%95%EC%9D%B8', readFixture)).toBe(true);
    expect(readApprovalEvidence(path + '#나가기', readFixture)).toBe(false);
    expect(readApprovalEvidence(path + '#빠진-섹션', readFixture)).toBe(false);
    expect(readApprovalEvidence('사용자 승인', readFixture)).toBe(false);
  });
});
