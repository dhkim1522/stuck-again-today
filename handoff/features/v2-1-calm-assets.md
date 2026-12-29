# 2.0 자산 탭과 오늘의 결산 정리 (v2.1 calm)

관련 이슈: #324 · 브랜치 `codex/v2.1-calm` · 정책 기준 `5c7b791a`

## 목표와 범위

- 2.0 수첩 자산 탭과 장 마감 결산(오늘의 결산)을 승인된 시안대로 정리한다. 접으면 합산, 펼치면 개별 내역이다. 현금·주식 금액은 비율 막대 바로 아래에 둔다.
- 2.0 화면에 보이는 자산 용어를 통일한다.
- 2.0(`chapterEdition`)만 바꾼다. 1.0 화면, 엔진, 저장 형식, 계산식은 그대로다.

## 확정된 결정

- 펼침 부품은 [SummaryDetails](../../src/ui/SummaryDetails.tsx)다. 기존 `DisclosureButton`을 그대로 쓰고 `aria-expanded`·`aria-controls`로 내용 칸을 연다. 처음에는 접혀 있다. [행동 목록](../../docs/design-system/actions.json)의 `summary-details`, [화면 목록](../../docs/pixel/SCREEN_INDEX.md), [검수 카탈로그](../../tests/design/catalog.tsx)에 반영했다.
  - `scripts/policy/ui-registry.mjs`에는 넣지 않았다. 카탈로그의 `data-specimen` 집합이 `sharedComponents`와 같아야 하는 검사가 있어, 새 공통 부품 등록은 메인 판단으로 남겼다. 카탈로그에서는 `data-check`로 검사한다.
- 결산에서 접혀 있어도 보이는 줄: 반대매매, 상장폐지, 연체·유예·상환, 담보 부족, 월급·위로금·보너스. [결산 목록](../../src/ui/Settle.tsx)의 `SettlementList` · [분류](../../src/ui/settlementHoldings.ts)
- 억 단위 어림 금액은 「약 12억 1,869만 원」 형식이다. [roughWon](../../src/ui/format.ts)
- 보유 종목이 없으면 자산 탭의 「주식」 펼침 칸을 그리지 않는다. [수첩](../../src/ui/Notebook.tsx)
- 결산 맨 위 %는 총자산 기준, 「보유 종목 합계」의 %는 주식만의 등락률이다. 두 값이 다를 수 있다.
- 용어는 [문구 기준 6장 「2.0 화면 용어」](../../CONTENT_RULES.md)와 [UI 규칙](../../docs/pixel/UI_RULES.md)에 적었다. 「평가 손익」「실현 손익」「오늘 손익」「전업 투자」「신용 잔액」은 그대로다. 이야기 대사, 기사 본문, 변수명, 저장 키, 1.0 문구는 바꾸지 않았다. 「주문에 쓸 현금」(주문 화면)은 뜻이 달라 유지했다.

## 완료한 작업

- 시안 적용 커밋과 용어 통일 커밋 두 개로 나눴다.
- 여러 줄 결산을 전제로 한 브라우저 검사는 펼친 뒤 같은 사실을 확인하게 바꿨다. 공용 도우미는 [month-summary](../../tests/lib/month-summary.mjs)다.
- 전후 캡처: [calm-assets](../../docs/screens/game-2.0/calm-assets/) 390·320 폭 × 8상황(빚 55세, 반대매매 55세, 월급날, 소식 있는 날, 보유 없음 수첩·결산, 글자 크게 보기 결산·자산) × 전·후·후 펼침. 전 캡처는 HEAD 빌드에 같은 시험 데이터를 넣어 찍었다.

## 검수 상태

- 통과: `npx tsc --noEmit`, `npx vitest run` 전체, `node tests/ui-standards-check.mjs`, test:design 묶음, 바뀐 브라우저 검사들(focus·parity·budget·driver·early-retirement·recovery·news-return·ui-polish·wardrobe·employment 390/320·blind-date).
- 실패 1건: `tests/chapter-scheduled-company-news-check.mjs`의 「settlement: 44px 터치 영역」(320×568). 결산 버튼 높이가 `43.999969…`(44 − 2⁻¹⁵)로 측정된다. 버튼 위치가 y≈495로 바뀌며 생긴 좌표 정밀도 오차이고 실제 높이는 44px다. 공통 규칙에 `min-height`를 더하면 통과하지만 공통 부품 내부를 화면별로 덮어쓰는 것이라 되돌렸다. 선택지(공통 터치 토큰 보정, 검사 허용 오차, 배치 조정)는 메인이 정한다.
- 추가로 통과: parity·budget·driver·early-retirement·chapter-recovery-play·focus(최신 `out/chapters`로 재실행), breaking-check·card-share(1.0 `dist` 빌드), chapter-clock-rules·daily-play·reopen-life-events·settle-close-back·settle-over-card·store·ui-layout, delisting-play, interlude-art-play, life-cards-v3.
- 기존 실패(HEAD 빌드에서도 같은 실패): `life-v3-evening-check`(19시 산책 카드 그림이 겨울판), `onboard-check`(6건, `.sheet .tabs button` 없음), `v2-check`(월급날 특별 장면 주소).
- 환경이 없어 판정하지 않음: `chapter-local-tools-check`(:5180 전용 서버 필요), `chapter-review-compat-check`(:5177·:5179 서버 필요, 저장 왕복 검사).
- 미완료: `tests/life-playthrough.mjs --run alone`(261주, 시간 부족).
- 화면 기준 이미지는 갱신하지 않았다. 결산·자산 탭의 기준 이미지와 달라진다.

## 다음에 할 일

- 독립 검수 통과: [5차 확인](v2-1-review-result.md#5차-확인). 44px 측정 오차는 검사에서 0.001px까지 허용했고, 「신용 빌린 돈」으로 표기를 모두 맞췄다.
- 펼친 내용의 글자는 시안보다 조금 큰 지금 크기를 유지한다. (사용자 승인 2026-12-29)
- `SummaryDetails`를 `ui-registry`의 공통 부품으로 올리는 일은 병합 뒤 정책 PR로 할 수 있다. 지금은 두 화면이 같은 부품을 직접 렌더하고 카탈로그에서 검사한다.
- 화면 비교 승인(`docs/design-system/visual-approvals.json`)은 규칙상 `main`의 선행 PR이 필요하다. `main` 병합을 결정할 때 27개 상태를 비교해 함께 처리한다.
- 남은 관찰: 펼치면 하단 닫기 버튼이 내려간다. 글자 크게 보기에서 스크롤 표시 ⌄가 마지막 줄 위에 겹친다. 320에서 「장 마감」, 글자 크게 보기 자산 탭에서 「내 정보」가 두 줄이 된다.
