import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';
import { isDesignCustomProperty } from '../policy/ui-registry.mjs';

const root = new URL('../../', import.meta.url);
const target = 'docs/design-system/TOKENS.md';
const foundations = 'src/ui/style.css';
const consoleStyles = 'src/ui/console-ui.css';
const reading = 'src/ui/reading-layout.css';
const fonts = 'src/ui/fontSubsets.css';

const readSource = path => readFileSync(new URL(path, root), 'utf8');
const sourceLink = path => `[${path.split('/').at(-1)}](../../${path})`;
const code = value => `\`${value.replaceAll('|', '\\|')}\``;

function table(headings, rows) {
  return [
    `| ${headings.join(' | ')} |`,
    `| ${headings.map(() => '---').join(' | ')} |`,
    ...rows.map(row => `| ${row.join(' | ')} |`),
    '',
  ];
}

function declaration(find, path, selector, property) {
  const values = find(path, selector).flatMap(rule => rule.nodes
    .filter(node => node.type === 'decl' && node.prop === property)
    .map(node => node.value + (node.important ? ' !important' : '')));
  if (!values.length) throw new Error(`${path}에서 ${selector}의 ${property} 선언을 찾을 수 없습니다.`);
  return values.map(code).join(' → ');
}

function section(title, selections, find) {
  const rows = selections.flatMap(([path, selector, properties]) => properties.map(property =>
    [code(selector), code(property), declaration(find, path, selector, property), sourceLink(path)]));
  return [`## ${title}`, '', ...table(['선택자', '속성', '값', '원본'], rows)];
}

export function renderTokens(read = readSource) {
  const files = new Map([foundations, consoleStyles, reading, fonts]
    .map(path => [path, postcss.parse(read(path), { from: path })]));
  const find = (path, selector) => {
    const rules = [];
    files.get(path).walkRules(rule => {
      if (rule.selectors.includes(selector)) rules.push(rule);
    });
    return rules;
  };
  const customProperties = [];
  for (const [path, sheet] of files) {
    sheet.walkDecls(/^--/, ({ prop, value, parent }) => {
      if (parent.type === 'rule' && (parent.selectors.includes(':root') || isDesignCustomProperty(prop))) {
        customProperties.push([code(prop), code(value), code(parent.selector), sourceLink(path)]);
      }
    });
  }

  const fontRows = [];
  for (const path of [foundations, fonts]) {
    files.get(path).walkAtRules('font-face', rule => {
      const values = new Map(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value]));
      fontRows.push([
        code(values.get('font-family')), code(values.get('src')),
        code(values.get('font-weight') ?? 'normal'), sourceLink(path),
      ]);
    });
  }

  return [
    '<!-- scripts/design/tokens.mjs로 생성 -->',
    '# 게임 디자인 토큰',
    '',
    '공통 값은 제품의 CSS에서 읽습니다. 값을 바꿀 때는 원본 CSS를 수정하고 `node scripts/design/tokens.mjs`를 실행하세요. `node scripts/design/tokens.mjs --check`로 일치 여부를 확인합니다.',
    '',
    '## 색과 공통 변수',
    '',
    '남색 면과 크림색 글자를 기본으로 씁니다. 금색은 주요 행동과 선택 및 초점에, `--up`과 `--down`은 상승과 하락에 씁니다. 화면 크기에 따른 `--touch-size`와 `--reading-scale`은 게임이 계산합니다. [화면 부품 규칙](../pixel/UI_RULES.md) · [화면 크기 계산](../../src/ui/App.tsx)',
    '',
    ...table(['변수', '값', '적용 범위', '원본'], customProperties),
    ...section('선택과 상태의 색', [
      [foundations, '.go:disabled', ['background', 'color']],
      [foundations, '.act.buy', ['background']],
      [foundations, '.act.sell', ['background']],
      [consoleStyles, '.ui-filter-button[aria-pressed="true"]::before', ['background']],
      [consoleStyles, '.ui-tabs > button[aria-selected="true"]', ['background', 'color']],
      [consoleStyles, '.ui-tabs > button[aria-current="page"]', ['background', 'color']],
      ...['rumor', 'official', 'life', 'warning', 'friend'].map(tone =>
        [consoleStyles, `.ui-status-badge[data-tone="${tone}"]`, ['background']]),
    ], find),
    '## 글꼴',
    '',
    ...table(['글꼴 이름', '파일', '굵기', '원본'], fontRows),
    ...section('글자 크기와 행간', [
      [foundations, 'body', ['font-family', 'font-variant-numeric']],
      ...['.t9', '.t11', '.t11b', '.t14'].map(selector =>
        [foundations, selector, ['font-size', 'line-height', 'font-weight']]),
      [consoleStyles, '.ui-header-title', ['font-size', 'font-weight', 'line-height']],
    ], find),
    ...section('간격과 모서리', [
      [consoleStyles, '.ui-panel', ['border-radius']],
      [consoleStyles, '.ui-header', ['padding-inline', 'gap']],
      [consoleStyles, '.ui-header-actions', ['gap']],
      [foundations, '.btns', ['gap']],
      [consoleStyles, '.ui-disclosure-button', ['gap', 'padding', 'border-radius']],
      [consoleStyles, '.ui-filter-button', ['border-radius']],
    ], find),
    ...section('터치 영역과 키보드 초점', [
      [consoleStyles, '.ui-icon-button', ['min-width', 'min-height']],
      [consoleStyles, '.ui-action', ['min-height']],
      [consoleStyles, '.ui-tabs > button', ['min-height']],
      [consoleStyles, '.ui-filter-button', ['min-width', 'min-height']],
      [consoleStyles, '.ui-disclosure-button', ['min-block-size']],
      [consoleStyles, '.ui-text-button', ['min-height']],
      [foundations, 'button:focus-visible', ['outline', 'outline-offset']],
    ], find),
    ...section('움직임', [
      [foundations, 'button', ['transition']],
      [foundations, '.sheet', ['transition']],
      [foundations, '.reduce-motion button', ['transition']],
      [foundations, '.reduce-motion .sheet', ['transition']],
    ], find),
  ].join('\n');
}

export function tokensAreCurrent(read = readSource) {
  return read(target) === renderTokens(read);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [arg, ...extra] = process.argv.slice(2);
  if (extra.length || (arg !== undefined && arg !== '--check')) {
    console.error('사용법  node scripts/design/tokens.mjs [--check]');
    process.exitCode = 1;
  } else if (arg === '--check') {
    if (tokensAreCurrent()) console.log(`${target} · 제품 CSS와 일치`);
    else {
      console.error(`${target} · 제품 CSS와 다릅니다. node scripts/design/tokens.mjs를 실행하세요.`);
      process.exitCode = 1;
    }
  } else {
    writeFileSync(new URL(target, root), renderTokens());
    console.log(`${target} · 제품 CSS에서 생성`);
  }
}
