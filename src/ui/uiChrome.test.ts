import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Icon, type IconName } from './art.tsx';
import { ActionButton, ActionLink, CompactFilterButton, ConfirmationPanel, Panel, TabBar, TabButton } from './UiChrome.tsx';

describe('공통 화면 부품', () => {
  it('일반 버튼, 제출 버튼, 링크의 원래 HTML 의미를 보존한다', () => {
    const button = renderToStaticMarkup(createElement(ActionButton, { children: '닫기' }));
    const form = renderToStaticMarkup(createElement(Panel, { as: 'form' },
      createElement(ActionButton, { type: 'submit', variant: 'primary', disabled: true, children: '시작하기' }),
    ));
    const link = renderToStaticMarkup(createElement(ActionLink, { href: '/test', children: '테스트 도구' }));

    expect(button).toContain('type="button"');
    expect(form).toMatch(/^<form\b/);
    expect(form).toContain('type="submit"');
    expect(form).toContain('disabled=""');
    expect(link).toMatch(/^<a\b/);
    expect(link).toContain('href="/test"');
  });

  it('확인 창은 제목과 두 조작을 표시하고 설명은 있을 때만 연결한다', () => {
    const props = {
      idPrefix: 'example',
      title: '선택을 적용할까요?',
      cancel: { label: '취소', onClick: () => {} },
      confirm: { label: '적용', onClick: () => {} },
    };
    const minimal = renderToStaticMarkup(createElement(ConfirmationPanel, props));
    expect(minimal).toContain('role="dialog" aria-modal="true" aria-labelledby="example-title"');
    expect(minimal).toContain('<h2 class="t14 title" id="example-title">선택을 적용할까요?</h2>');
    expect(minimal).toContain('<div class="btns"><button type="button" class="btn ui-action t11">취소</button><button type="button" class="btn main ui-action t11b">적용</button></div>');
    expect(minimal).not.toContain('aria-describedby');
    expect(minimal).not.toContain('<p');
    expect(minimal).not.toContain('disabled');

    const busy = renderToStaticMarkup(createElement(ConfirmationPanel, {
      ...props,
      description: '진행을 저장해요.',
      busy: true,
    }));
    expect(busy).toContain('aria-describedby="example-description" aria-busy="true"');
    expect(busy).toContain('<p class="t9 sub txt" id="example-description">진행을 저장해요.</p>');
    expect(busy.match(/disabled=""/g)).toHaveLength(2);
  });

  it('탭, 탐색, 토글의 선택 상태를 각각 알린다', () => {
    const tabs = renderToStaticMarkup(createElement(TabBar, { 'aria-label': '검수' },
      createElement(TabButton, { selected: true, children: '설정' }),
    ));
    const nav = renderToStaticMarkup(createElement(TabBar, { mode: 'navigation' },
      createElement(TabButton, { mode: 'page', selected: true, children: '뉴스' }),
      createElement(TabButton, { mode: 'page', selected: false, children: '종목' }),
    ));
    const toggle = renderToStaticMarkup(createElement(CompactFilterButton, { selected: false, children: '전체' }));

    expect(tabs).toContain('role="tablist"');
    expect(tabs).toContain('role="tab" aria-selected="true"');
    expect(nav).toMatch(/^<nav\b/);
    expect(nav.match(/aria-current="page"/g)).toHaveLength(1);
    expect(toggle).toContain('aria-pressed="false"');
  });

  it('보조 아이콘에 승인된 SVG와 기존 표시 속성을 적용한다', () => {
    const render = (name: IconName) => renderToStaticMarkup(createElement(Icon, { name, size: 18, className: 'custom-icon' }));
    const back = render('back');
    expect(render('l')).toBe(back);
    expect(back).toMatch(/<svg width="18" height="18" viewBox="0 0 24 24" class="icon custom-icon" aria-hidden="true" data-on="undefined">/);
    expect(render('more')).toContain('stroke-width="3"');
    for (const name of ['gear', 'messages', 'building'] as const) {
      const source = readFileSync(new URL(`../assets/ui-icons/${name}.svg`, import.meta.url), 'utf8');
      const path = source.match(/\bd="[^"]+"/)?.[0];
      expect(path).toBeDefined();
      expect(render(name)).toContain(path);
    }
  });

  it('화면은 공통 스타일을 직접 지정하는 대신 공통 부품을 사용한다', () => {
    const folder = new URL('./', import.meta.url);
    const commonClass = /(?<![\w-])(?:ui-action|ui-icon-button|ui-panel|ui-tabs|ui-filter-button|ui-text-button|btn|btns|act|go|sleep|hbtn)(?![\w-])/;
    const classAttributes = /\bclassName\s*=\s*(?:"[^"]*"|'[^']*'|\{`[^`]*`\}|\{[^}]*\})/g;
    const files = readdirSync(folder).filter(file => file.endsWith('.tsx') && file !== 'UiChrome.tsx');
    const violations = files.flatMap(file => {
      const source = readFileSync(new URL(file, folder), 'utf8');
      return (source.match(classAttributes) ?? [])
        .filter(attribute => commonClass.test(attribute))
        .map(attribute => `${file}: ${attribute}`);
    });

    expect(violations).toEqual([]);
  });
});
