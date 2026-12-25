# 2.1 새 이야기 구현

## 목표와 범위

2.1 대본(`docs/game-2.0/revamp/stories/`)의 일곱 편을 life-v3 시장으로 새로 시작한 판에 붙인다. 예전 판(life-v1·v2)은 카드·날씨·컷·엔딩·시장 지문이 그대로다.

- 브랜치 `codex/v2.1-story-impl`, 작업 폴더 `stuck-again-v21-story-impl`. 정책 기준 `origin/main 5c7b791`. 대본 최종본은 병합 커밋 `8b89b91`로 받았다.
- 이번 범위: 공통 바탕과 이야기 3 「돌아온 사람」 전체(대본 [3-returned.md](../../docs/game-2.0/revamp/stories/3-returned.md)). 나머지 여섯 편은 아직 없다.
- 「지금 사귀는 중」 판정은 다른 작업(`codex/v2.1-life-cards`)이 만든다. 이 브랜치는 그 판정을 쓰지 않는다.

## 확정된 결정

- 대본 문구는 이야기마다 데이터 파일 한 곳에 그대로 둔다: [returned.ts](../../src/data/stories/returned.ts). 모으는 곳은 [index.ts](../../src/data/stories/index.ts)다.
- life-v3 판별은 `isNewStoryMarket(calendar)` 하나로 한다. 카드 창(열림·놓침·숨은 값)은 시각으로 계산해 클라이언트와 서버 재생(`server/src/verifiedLife.ts`)이 같은 창을 본다.
- 화면에 내지 않는 기록(숨은 값, 놓침 문장이 없는 카드의 놓침)은 문장 `STORY_HIDDEN_TEXT`('·')로 저장한다. 저장 형식이 빈 문장을 받지 않기 때문이다. 일대기·요약·엔딩에서는 `isShownFactText`로 뺀다.
- 카드가 열릴 때 남기는 숨은 값(`marks`)은 고른 선택보다 먼저 기록한다(클라이언트 commit과 서버 bundle 모두).
- 대본이 비를 전제로 쓴 날(`STORY_RAIN_DATES`)은 life-v3 판에서 비로 둔다. 날씨는 시세에 쓰이지 않는다.
- 「돌아온 사람」이 진행 중인 동안 다른 카드의 「교제하기」를 숨긴다(`STORY_HIDDEN_CHOICES`).
- 결말에 따라 기존 카드 두 장을 다시 열거나 닫는다(`STORY_CARD_RULES`, 대본 13절, life-v3만).
- 45·55세 결혼식은 주말 장소 「모임 결혼식에 가기」(축의금 5만 원, 2시간)로 연다.
- R5·S5 카드 제목 「월요일 아침」은 대본에 제목이 없어 정했다.

## 편을 하나 더하는 방법

[index.ts](../../src/data/stories/index.ts) 머리말의 1~4번을 따른다. 요약하면 다음과 같다.
1. `src/data/stories/<이야기>.ts`에 카드(`when`, `variants`, `marks`, `factStep`, `chained`)와 컷·엔딩·규칙을 쓴다.
2. `StoryId`와 `STORY_CARDS` 및 필요한 표(`STORY_CARD_VARIANTS`, `STORY_CLIP_TEXTS`, `STORY_RAIN_DATES`, `STORY_HIDDEN_CHOICES`, `STORY_CARD_RULES`, `STORY_CLIPS`, `STORY_ENDINGS`)에 펼친다.
3. 결말마다 첫 카드부터 컷·엔딩까지 테스트를 쓴다. 본보기는 [returnedStory.test.ts(엔진)](../../src/engine/returnedStory.test.ts), [returnedStory.test.ts(화면·서버 재생)](../../src/ui/returnedStory.test.ts), [returnedClips.test.ts](../../src/ui/returnedClips.test.ts).
4. 예전 판은 [lifeStoryV3.test.ts](../../src/engine/lifeStoryV3.test.ts), `npx tsx src/tools/market-fingerprint.ts check`, `npx vitest run src/engine/lifeMarketFingerprints.test.ts`로 확인한다.
5. 실제 빌드는 [returned-story-play.mjs](../../tests/returned-story-play.mjs)처럼 시드 저장을 넣고 카드마다 캡처한다.

## 완료한 작업

- `dd3bd0b` 공통 바탕: 조건(전부·하나라도·없음), 문장 변형, 숨은 값과 놓침, 이어 뜨는 카드, 선택지 숨김, 비 날짜, 컷·엔딩 자리, 주말 결과 문장
- `a6d84d7` 「돌아온 사람」 카드와 갈래: 지안 판(35세), 소개팅 판(45세), 45·55세 결혼식, `canStartRelationship`, `blindDateRelationship`
- `083896d` 나이 전환 컷과 엔딩 문장
- 브라우저 검사 [tests/returned-story-play.mjs](../../tests/returned-story-play.mjs)

## 확인 방법

- `npx tsc --noEmit`, `npx vitest run`, `npm run server:test`
- `npm run build:chapters` 뒤 `node tests/returned-story-play.mjs [break|hold|cafe]`(인자가 없으면 셋 다)
  - `break`: 35세 해원 판 → 헤어짐 → 지안 → 45세 결혼식. `hold`: 해원을 붙잡음. `cafe`: 45세 4월에 헤어진 사람 판.
  - `STORY_WIDTH=320`으로 좁은 폭을 본다. 캡처는 `out/returned-story-ui/<폭>/`.
  - `STORY_STRICT_LABEL=1`이면 「지안에게 못 간다고 답한다」의 줄바꿈을 실패로 본다(지금은 경고).

## 다음에 할 일

- 메인 결정 대기: 「지안에게 못 간다고 답한다」가 390·320폭 모두 두 줄이다(두 버튼 나란한 칸). 대본 문구를 줄일지, 공통 부품에 맞출지 정한다. 결정되면 `STORY_STRICT_LABEL=1`을 기본으로 바꾼다.
- 그림: `hold` 35→45 첫 컷은 그림 `platform`(아침 지하철 승강장)인데 문장은 비 오는 버스 정류장이다. 비 오는 카드 그림(정류장 벤치)이 「비 오는 공원 입구」 카드에도 쓰인다. 이미지 할 일로 넘긴다.
- 문구 검토: 'returned'를 연애 묶음(`isRomanceBundle`)에 넣어 다른 활동을 고르면 「가지 않았다」로 기록되고, 경마 알림 「만남에 가지 않아요」가 결혼식 날에도 뜬다.
- 미구현: 이야기 2 「바닥에서 사흘」과 겹치는 날은 자리만 있다. 20시 뒤에 뜨는 카드에는 자기 전 경고가 없다.
- 순서: 엔딩 `afterCareer`는 `careerOutcome` 뒤에 밀리고, 「카」 해원 판의 20 컷은 기존 컷에 밀린다.
- 나머지 여섯 편.

## 검수 상태

자동 검사와 390·320폭 브라우저 세 경로는 통과했다. 독립 검수(tester)는 아직이다.
