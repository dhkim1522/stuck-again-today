<!-- scripts/design/tokens.mjs로 생성 -->
# 게임 디자인 토큰

공통 값은 제품의 CSS에서 읽습니다. 값을 바꿀 때는 원본 CSS를 수정하고 `node scripts/design/tokens.mjs`를 실행하세요. `node scripts/design/tokens.mjs --check`로 일치 여부를 확인합니다.

## 색과 공통 변수

남색 면과 크림색 글자를 기본으로 씁니다. 금색은 주요 행동과 선택 및 초점에, `--up`과 `--down`은 상승과 하락에 씁니다. 화면 크기에 따른 `--touch-size`와 `--reading-scale`은 게임이 계산합니다. [화면 부품 규칙](../pixel/UI_RULES.md) · [화면 크기 계산](../../src/ui/App.tsx)

| 변수 | 값 | 적용 범위 | 원본 |
| --- | --- | --- | --- |
| `--bg` | `#101728` | `:root` | [style.css](../../src/ui/style.css) |
| `--sheet` | `#171f32` | `:root` | [style.css](../../src/ui/style.css) |
| `--card` | `#252f48` | `:root` | [style.css](../../src/ui/style.css) |
| `--line` | `#414e6a` | `:root` | [style.css](../../src/ui/style.css) |
| `--edge` | `#53627c` | `:root` | [style.css](../../src/ui/style.css) |
| `--ink` | `#f1e7d4` | `:root` | [style.css](../../src/ui/style.css) |
| `--sub` | `#b5bfd2` | `:root` | [style.css](../../src/ui/style.css) |
| `--dim` | `#9ca9c1` | `:root` | [style.css](../../src/ui/style.css) |
| `--up` | `#ff9298` | `:root` | [style.css](../../src/ui/style.css) |
| `--down` | `#96baff` | `:root` | [style.css](../../src/ui/style.css) |
| `--sun` | `#f3d295` | `:root` | [style.css](../../src/ui/style.css) |
| `--sun-deep` | `#ae7948` | `:root` | [style.css](../../src/ui/style.css) |
| `--hud` | `rgba(13, 18, 33, 0.8)` | `:root` | [style.css](../../src/ui/style.css) |
| `--grip` | `#6a7595` | `:root` | [style.css](../../src/ui/style.css) |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | `:root` | [style.css](../../src/ui/style.css) |
| `--sheet-move` | `0.28s var(--ease-out)` | `:root` | [style.css](../../src/ui/style.css) |
| `--ui-header` | `#222c43` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-focus` | `#f3d295` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-info` | `#bde6df` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-info-surface` | `#202f47` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-warning-surface` | `#342b2b` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-buy` | `#ab3948` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-buy-shadow` | `#7d2733` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-sell` | `#3158a3` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-sell-shadow` | `#25437e` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-radius` | `4px` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-gutter` | `16px` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-amount-text` | `1.3125rem` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-prize-amount` | `2.625rem` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-prize-amount-mid` | `1.875rem` | `:root` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-touch` | `max(44px, var(--touch-size, 44px))` | `:root, #stage` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-title-size` | `max(52px, var(--ui-touch))` | `:root, #stage` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-tab-size` | `max(48px, var(--ui-touch))` | `:root, #stage` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-action-size` | `max(52px, var(--ui-touch))` | `:root, #stage` | [console-ui.css](../../src/ui/console-ui.css) |
| `--ui-scene-action-size` | `max(56px, var(--ui-touch))` | `:root, #stage` | [console-ui.css](../../src/ui/console-ui.css) |
| `--badge-scale` | `var(--reading-scale, 1)` | `.ui-status-badge` | [console-ui.css](../../src/ui/console-ui.css) |
| `--stock-row-primary` | `19px` | `.ui-action[data-tone="stock-row"]` | [console-ui.css](../../src/ui/console-ui.css) |
| `--stock-row-meta` | `16px` | `.ui-action[data-tone="stock-row"]` | [console-ui.css](../../src/ui/console-ui.css) |
| `--reading-compact-title` | `calc(1.25rem * var(--reading-scale, 1))` | `:root, #stage` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-compact-body` | `calc(1rem * var(--reading-scale, 1))` | `:root, #stage` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-compact-meta` | `calc(.875rem * var(--reading-scale, 1))` | `:root, #stage` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-title` | `max(1.375rem, calc(1.25rem * var(--reading-scale, 1)))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-body` | `max(1.125rem, calc(1rem * var(--reading-scale, 1)))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-item` | `max(1.0625rem, calc(.9375rem * var(--reading-scale, 1)))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-meta` | `max(.9375rem, calc(.875rem * var(--reading-scale, 1)))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-compact-item` | `calc(.9375rem * var(--reading-scale, 1))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-caption` | `calc(.75rem * var(--reading-scale, 1))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-amount` | `max(1.75rem, calc(1.5rem * var(--reading-scale, 1)))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |
| `--reading-touch` | `max(44px, calc(var(--touch-size, 44px) + .125px))` | `#stage[data-chapter-edition]` | [reading-layout.css](../../src/ui/reading-layout.css) |

## 선택과 상태의 색

| 선택자 | 속성 | 값 | 원본 |
| --- | --- | --- | --- |
| `.go:disabled` | `background` | `var(--line)` | [style.css](../../src/ui/style.css) |
| `.go:disabled` | `color` | `var(--dim)` | [style.css](../../src/ui/style.css) |
| `.act.buy` | `background` | `var(--ui-buy)` | [style.css](../../src/ui/style.css) |
| `.act.sell` | `background` | `var(--ui-sell)` | [style.css](../../src/ui/style.css) |
| `.ui-filter-button[aria-pressed="true"]::before` | `background` | `var(--ui-focus)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-tabs > button[aria-selected="true"]` | `background` | `var(--ui-info-surface)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-tabs > button[aria-selected="true"]` | `color` | `var(--sun)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-tabs > button[aria-current="page"]` | `background` | `var(--ui-focus)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-tabs > button[aria-current="page"]` | `color` | `var(--bg)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-status-badge[data-tone="rumor"]` | `background` | `var(--sun)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-status-badge[data-tone="official"]` | `background` | `var(--ink)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-status-badge[data-tone="life"]` | `background` | `#346a58` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-status-badge[data-tone="warning"]` | `background` | `var(--ui-warning-surface)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-status-badge[data-tone="friend"]` | `background` | `#bacdd0` | [console-ui.css](../../src/ui/console-ui.css) |

## 글꼴

| 글꼴 이름 | 파일 | 굵기 | 원본 |
| --- | --- | --- | --- |
| `G9` | `url('../../docs/pixel/fonts/Galmuri9.woff2') format('woff2')` | `normal` | [style.css](../../src/ui/style.css) |
| `G11` | `url('../../docs/pixel/fonts/Galmuri11.woff2') format('woff2')` | `normal` | [style.css](../../src/ui/style.css) |
| `G11B` | `url('../../docs/pixel/fonts/Galmuri11-Bold.woff2') format('woff2')` | `normal` | [style.css](../../src/ui/style.css) |
| `G14` | `url('../../docs/pixel/fonts/Galmuri14.woff2') format('woff2')` | `normal` | [style.css](../../src/ui/style.css) |
| `GameUI` | `url('../assets/fonts/PretendardVariable.woff2') format('woff2')` | `100 900` | [fontSubsets.css](../../src/ui/fontSubsets.css) |
| `GameUI` | `url('../assets/fonts/GameUI-Common.woff2') format('woff2')` | `100 900` | [fontSubsets.css](../../src/ui/fontSubsets.css) |
| `GameUI` | `url('../assets/fonts/GameUI-Start.woff2') format('woff2')` | `100 900` | [fontSubsets.css](../../src/ui/fontSubsets.css) |
| `G14Title` | `url('../assets/fonts/GameUI-Title.woff2') format('woff2')` | `400` | [fontSubsets.css](../../src/ui/fontSubsets.css) |

## 글자 크기와 행간

| 선택자 | 속성 | 값 | 원본 |
| --- | --- | --- | --- |
| `body` | `font-family` | `GameUI, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif` | [style.css](../../src/ui/style.css) |
| `body` | `font-variant-numeric` | `tabular-nums` | [style.css](../../src/ui/style.css) |
| `.t9` | `font-size` | `18px` | [style.css](../../src/ui/style.css) |
| `.t9` | `line-height` | `22px` | [style.css](../../src/ui/style.css) |
| `.t9` | `font-weight` | `500` | [style.css](../../src/ui/style.css) |
| `.t11` | `font-size` | `22px` | [style.css](../../src/ui/style.css) |
| `.t11` | `line-height` | `28px` | [style.css](../../src/ui/style.css) |
| `.t11` | `font-weight` | `500` | [style.css](../../src/ui/style.css) |
| `.t11b` | `font-size` | `22px` | [style.css](../../src/ui/style.css) |
| `.t11b` | `line-height` | `28px` | [style.css](../../src/ui/style.css) |
| `.t11b` | `font-weight` | `700` | [style.css](../../src/ui/style.css) |
| `.t14` | `font-size` | `28px` | [style.css](../../src/ui/style.css) |
| `.t14` | `line-height` | `34px` | [style.css](../../src/ui/style.css) |
| `.t14` | `font-weight` | `700` | [style.css](../../src/ui/style.css) |
| `.ui-header-title` | `font-size` | `22px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-header-title` | `font-weight` | `700` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-header-title` | `line-height` | `1.25` | [console-ui.css](../../src/ui/console-ui.css) |

## 간격과 모서리

| 선택자 | 속성 | 값 | 원본 |
| --- | --- | --- | --- |
| `.ui-panel` | `border-radius` | `6px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-header` | `padding-inline` | `var(--ui-gutter) 4px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-header` | `gap` | `8px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-header-actions` | `gap` | `2px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.btns` | `gap` | `8px` | [style.css](../../src/ui/style.css) |
| `.ui-disclosure-button` | `gap` | `3px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-disclosure-button` | `padding` | `8px 10px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-disclosure-button` | `border-radius` | `3px` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-filter-button` | `border-radius` | `var(--ui-radius)` | [console-ui.css](../../src/ui/console-ui.css) |

## 터치 영역과 키보드 초점

| 선택자 | 속성 | 값 | 원본 |
| --- | --- | --- | --- |
| `.ui-icon-button` | `min-width` | `var(--ui-touch)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-icon-button` | `min-height` | `var(--ui-touch)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-action` | `min-height` | `var(--ui-touch)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-tabs > button` | `min-height` | `var(--ui-touch)` → `var(--ui-tab-size)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-filter-button` | `min-width` | `var(--ui-touch)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-filter-button` | `min-height` | `var(--ui-touch)` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-disclosure-button` | `min-block-size` | `max(62px, var(--ui-touch))` | [console-ui.css](../../src/ui/console-ui.css) |
| `.ui-text-button` | `min-height` | `var(--ui-touch)` | [console-ui.css](../../src/ui/console-ui.css) |
| `button:focus-visible` | `outline` | `3px solid var(--sun)` | [style.css](../../src/ui/style.css) |
| `button:focus-visible` | `outline-offset` | `-3px` | [style.css](../../src/ui/style.css) |

## 움직임

| 선택자 | 속성 | 값 | 원본 |
| --- | --- | --- | --- |
| `button` | `transition` | `background-color 120ms var(--ease-out), color 120ms var(--ease-out), box-shadow 70ms var(--ease-out), padding 70ms var(--ease-out)` | [style.css](../../src/ui/style.css) |
| `.sheet` | `transition` | `transform var(--sheet-move)` | [style.css](../../src/ui/style.css) |
| `.reduce-motion button` | `transition` | `none` | [style.css](../../src/ui/style.css) |
| `.reduce-motion .sheet` | `transition` | `none` | [style.css](../../src/ui/style.css) |
