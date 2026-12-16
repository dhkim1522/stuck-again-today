# 매판 달라지는 2.0 시장

기준 c10ee7e · [결정 기록](life-roadmap-decisions.md) 1순위

새 게임에서 판별 시장을 생성한다. 같은 판은 장 전환과 저장 복구, 서버 재생에서도 시세·기사와 체결 결과가 일치해야 한다. 예전 저장과 계정 최고 기록을 보존한다. 기존 조작 화면과 흐름은 유지한다.

구현 빌드 `index-DnTDQL6y.js` · [화면 근거](../ui-evidence/life-market-runs.json)

## 동작과 기록

- 이름 입력 → 새 판 등록 → 첫 출근과 그 판의 기업 소문 → 주식 화면에서 거래 또는 관망 → 잠자기, 다음 나이와 이어하기로 이어진다. 기사 열람 여부와 주문은 사람마다 달라도 그 판의 시세는 유지된다. 기존 주문·속보·일정·나이 전환 화면을 그대로 사용한다.
- 온라인은 서버가 뽑은 128비트 난수로, 오프라인은 기기에서 생성한 난수로 다섯 장을 만든다. 오프라인으로 시작한 판은 기존대로 로컬에만 기록한다. [시장 생성](../../src/data/lifeMarkets.ts) · [생애별 일정](../../src/engine/lifeRegimePlan.ts) · [시장 복구](../../src/engine/chapterMarket.ts)
- 국면에 맞는 시장·업종별 충격과 기업 가치 변화, 기업 소식의 결과 확률을 함께 정한다. 횡보장에도 개별 공시는 유효하다. 임시 휴장과 맞물린 기사나 폭염 같은 계절 사건은 날짜 제약을 지킨다. [기사](../../src/data/lifeRegimeNews.ts) · [국면과 수치](../../src/data/lifeRegimes.ts)
- 생성판은 매분 거래할 수 있다. 시드에 따라 20~40분 간격, 장 경계, 사건 시각에 기업 가치·심리·선반영·세력을 갱신하고 나머지 분봉은 종목별 잔물결을 반영한다. 구판은 기존 분봉 계산과 서버 녹화를 유지한다.
- 서버는 생성판의 시드와 거래일 아침 상태를 보관하고 밀린 입력을 날짜별로 검증한다. 같은 입력을 재시도할 때 접수 시각을 바꾸지 않는다. 시드는 거래 검증에만 사용하고, 최고 순자산은 직전 회복판과 한 순위표에서 비교한다. DB 스키마 변경은 없다. [검증 API](../../server/src/routes/verifiedLives.ts)
- 이후 새 판의 시세 규칙이나 일정이 바뀌면 별도의 생성기 버전을 부여한다. 이미 발급한 seeded-v1의 가격 자료와 규칙은 함께 유지한다. 서버가 시세를 계산하더라도 공개된 시드로 미래를 사전에 계산할 가능성은 남는다.

## 소개팅 개연성 검토

29세에 제안이 없는 판, 거절한 판, 약속만 잡고 놓친 판에는 실제 첫 만남과 지출·후속 연락을 만들지 않는다. 만남이 성립해야 다음 평일 연락이 열린다. 차 약속을 놓쳐도 첫 만남이 있었으면 35세에 다시 연락할 수 있다. 날짜 변경은 재예약을 선택했을 때에만 반영한다. 35세의 교제 합의는 실제 재회와 후속 만남을 거치고, 45세 계약·55세 산책·67세 카페와 일대기는 실제 선택 기록을 따른다. [기존 경로 비교](../../docs/game-2.0/stories/blind-date-paper-play.md)

## 자동 검사

- 앱 타입 검사와 78개 파일 876건, 서버 타입 검사와 107건, 일반 API 흐름 124건, UI 기준 검사와 `npm run build:chapters` 통과. [신규 시장 회귀](../../src/engine/seededLifeMarkets.test.ts) · [분봉](../../src/engine/seededMarketSampling.test.ts) · [소개팅](../../src/engine/blindDateWindows.test.ts) · [새 게임과 복원](../../src/ui/seededChapterPlay.test.ts)
- 표본 128판 모두 6국면을 포함했다. 순서 116가지, 기간 12~36거래일, 첫 출근 소문 26종과 44개 기업을 확인했다. 32판에서 소개팅 날짜·거절·재예약과 연휴 이후의 후속 날짜, 서버와 기기의 일치를 확인했다.
- 로컬 Wrangler와 격리 DB에서 새 판과 기존 회복판 모두 5개 장을 정산하고 회원에게 귀속했다. 신규 판의 한 예에서 공통 엔진과 검증 서버는 같은 35,248,000원을 계산했다. 구판 29개 시장 버전의 진입 전일과 다음 거래일 분봉·뉴스·이야기 상태의 해시는 기준판과 일치했다.
- [새 게임 검사](../../tests/seeded-life-play.mjs)에서 등록 응답을 고정하고 08:42 [만병통치바이오 속보](../../docs/screens/game-2.0/life-market-runs/opening-article.png) → 관련 종목 → [1,425원 한 주 매수](../../docs/screens/game-2.0/life-market-runs/opening-fill.png) → 이어하기 → [보유 주식 기사](../../docs/screens/game-2.0/life-market-runs/resumed-article.png) → 뉴스 목록 초점 복귀를 확인했다. 비정상 등록 응답으로 시작한 별도 판은 다른 로컬 시드를 사용했다. 고정 시장의 미래칩스 공시 검사에서는 390px 매수와 320px 관망, 발표와 개장 전후를 비교했다.

## 독립 검수

- playcheck가 Chrome 390×844에서 새 게임을 시작했다. 29세 월말 정리 → 35세 동료와 검산 → 45세 가족 병원 동행 분담 → 55세 인계 → 67세 가게 마감과 [일대기](../../docs/screens/game-2.0/life-market-runs/67-memoir.png)에서 순자산 34,842,000원을 확인했다. `STORY_RECOVERY=1 node tests/blind-date-life-play.mjs A`로 같은 판을 유지했고 긴 구간의 시계는 검수 도구로 넘겼다.
- 공개판 `index-CxcTw3i-.js`의 서비스 워커와 캐시를 유지하고 미래칩스 한 주를 매수한 저장을 새 빌드에서 이어 열었다. [미래칩스 상세](../../docs/screens/game-2.0/life-market-runs/old-save-quote.png)에서 08:00 시세 44,650원과 주문 버튼을 보존했다. 같은 시각·수량의 두 화면 PNG가 일치했다. 재매수 후 다시 열어 두 주와 장부, 잔고 4,885,700원을 대조했다.
- [기준 화면](../../docs/pixel/SCREEN_PATTERNS.md#일곱-유형의-적용-방법)과 같이 `src/ui/ChapterApp.tsx`에서 `src/ui/App.tsx`의 Play에 시장을 전달한다. [고정판 첫 소문](../../docs/screens/game-2.0/life-market-runs/fixed-article.png)과 [새 판 첫 소문](../../docs/screens/game-2.0/life-market-runs/opening-article.png)은 같은 EventModal을 사용한다. 종목 상세는 Phone에서 StockDetail을 열며 JSX와 CSS를 따로 추가하지 않았다. 디자인 예외 없음.
- playcheck가 최종 빌드의 캡처를 열고 속보의 머리줄과 관련 종목·닫기 입력, 1분봉 선택, 매수·매도 활성 상태 및 `broker-trade.css` 출처를 비교했다. 미보유 시 매도는 비활성이고 한 주 매수 후 활성화된다. 화면별 스타일 덮어쓰기는 없다. 게임 소리 청감·실제 모바일 기기와 모든 시드 조합은 미검증이다.
