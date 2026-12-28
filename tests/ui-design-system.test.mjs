import { readFileSync, readdirSync } from 'node:fs';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { renderTokens, tokensAreCurrent } from '../scripts/design/tokens.mjs';
import { readExports, scanUI } from '../scripts/policy/ui-scan.mjs';
import {
  sharedClasses, sharedLayoutClasses, sharedUtilities, uiChromeComponents, uiChromePath, uiComponentModules,
} from '../scripts/policy/ui-registry.mjs';
import { findUiStandards } from './lib/ui-standards.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
// CSS 변수(--ui-…)는 클래스가 아니다.
const uiClasses = /(?<!-)\bui-[a-z-]+\b/g;

describe('제품에서 읽는 디자인 토큰', () => {
  it('공개 파일은 실제 CSS와 동기화되어 있다', () => {
    expect(tokensAreCurrent()).toBe(true);
    const original = read('docs/design-system/TOKENS.md');
    const changedGutter = path => path === 'src/ui/console-ui.css'
      ? read(path).replace(/--ui-gutter:[^;]+/, '--ui-gutter: 987px')
      : read(path);
    const regenerated = renderTokens(changedGutter);
    expect(regenerated).not.toBe(original);
    expect(regenerated).toContain('| `--ui-gutter` | `987px` |');
    expect(tokensAreCurrent(changedGutter)).toBe(false);
  });
});

describe('공통 부품과 클래스', () => {
  it('UiChrome에서 내보내는 모든 부품을 검사한다', () => {
    expect(readExports(read(uiChromePath))).toEqual(new Set(Object.keys(uiChromeComponents)));
    for (const [module, components] of Object.entries(uiComponentModules)) {
      const source = read(`src/ui/${module}.tsx`);
      for (const [name, classes] of Object.entries(components)) {
        expect(readExports(source).has(name), name).toBe(true);
        for (const className of classes) expect(source, name).toMatch(new RegExp(`\\b${className}\\b`));
      }
    }
  });

  it('모든 공통 ui- 클래스가 부품이나 외부 배치로 등록되어 있다', () => {
    const actual = new Set();
    for (const file of readdirSync(new URL('src/ui/', root)).filter(file => file.endsWith('.css'))) {
      postcss.parse(read(`src/ui/${file}`)).walkRules(({ selector }) => {
        for (const [, name] of selector.matchAll(/\.(ui-[a-z-]+)\b/g)) actual.add(name);
      });
    }
    expect(actual).toEqual(new Set([...sharedClasses, ...sharedLayoutClasses].filter(name => name.startsWith('ui-'))));
    for (const name of read(uiChromePath).match(uiClasses) ?? []) expect(sharedClasses.has(name), name).toBe(true);
    expect([...sharedUtilities].some(name => sharedClasses.has(name))).toBe(false);
  });

  it('두 검사 모두 DisclosureButton 우회를 차단한다', () => {
    const source = 'export const View = () => <div className="ui-disclosure-button" />;';
    expect(scanUI(source, 'src/ui/View.tsx').findings).toContainEqual(
      expect.objectContaining({ rule: 'shared-class', detail: 'div .ui-disclosure-button' }),
    );
    expect(findUiStandards(source, 'src/ui/View.tsx')).toContainEqual(
      expect.objectContaining({ level: '실패', message: expect.stringContaining('ui-disclosure-button') }),
    );
  });

  it('공통 부품에 전달한 인라인 간격과 높이 재정의를 검사한다', () => {
    const source = [
      'import { DisclosureButton as Reveal } from "./UiChrome";',
      'export const View = () => <Reveal expanded style={{ gap: 9, minHeight: 36, margin: 4, gridColumn: 1 }} />;',
    ].join('\n');
    expect(scanUI(source, 'src/ui/View.tsx').findings.map(({ detail }) => detail)).toEqual([
      '<Reveal> gap: 9', '<Reveal> min-height: 36',
    ]);
    expect(findUiStandards(source, 'src/ui/View.tsx').map(({ level }) => level)).toEqual(['실패', '실패']);
  });

  it('내부 간격과 터치 영역을 보호하고 외부 배치와 공통 정의를 허용한다', () => {
    const css = [
      '.chapter-more .ui-header { gap: 9px; }',
      '.character-setup .ui-action { MIN-HEIGHT: 36px; }',
      '.settings [class="wide ui-disclosure-button"] { min-block-size: 36px; }',
      '.chapter-more { --ui-touch: 36px; }',
      '.chapter-more .ui-header { margin-block: 12px; grid-column: 1 / -1; flex: 1; }',
      '.onboarding-layout { display: grid; gap: 8px; min-height: 36px; }',
      '.ui-panel .onboarding-layout { gap: 8px; min-height: 36px; }',
      '.ui-header + .later { gap: 8px; }',
    ].join('\n');
    const expected = [
      '.chapter-more .ui-header { gap: 9px }',
      '.character-setup .ui-action { min-height: 36px }',
      '.settings [class="wide ui-disclosure-button"] { min-block-size: 36px }',
      '.chapter-more { --ui-touch: 36px }',
    ];
    expect(scanUI(css, 'src/ui/page.css').findings.map(({ detail }) => detail)).toEqual(expected);
    expect(findUiStandards(css, 'src/ui/page.css').map(({ message }) => message)).toEqual(
      expected.map(detail => expect.stringContaining(detail)),
    );
    const canonical = [
      ':root { --ui-touch: max(44px, 3rem); }',
      '.ui-header { gap: 8px; }',
      '.ui-disclosure-button[aria-expanded="true"] { min-height: var(--ui-touch); }',
    ].join('\n');
    expect(scanUI(canonical, 'src/ui/console-ui.css').findings).toEqual([]);
  });
});
