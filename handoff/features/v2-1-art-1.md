# 2.1 그림 제작 (Codex 그림 세션)

브랜치 `codex/v2.1-art-1` · 바탕 `codex/v2.1` · [그림 할 일](../../docs/game-2.0/revamp/5-art-todo.md) · [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md)

상태: A1 상한가 퇴근길(3안 큰 달, 후보 A1-3)을 게임에 연결했다. A1의 1안(만세) 후보 두 장은 주인공의 소매가 옷장과 어긋나 쓰지 않는다.

## 누가 무엇을 하나

| 차례 | 맡는 쪽 | 하는 일 |
|---|---|---|
| 1 | 메인 세션 | 아래 지시문을 Codex 그림 세션에 보내고 결과를 받아 온다. |
| 2 | Codex 그림 세션 | 설명서를 읽고 이미지 생성 도구로 후보를 만든다. |
| 3 | 사용자 | 메인이 보여 준 후보에서 하나를 고르거나 고칠 점을 말한다. |
| 4 | 메인 세션 | 고른 원화를 규격에 맞춰 저장하고 제작 기록, 검사, 커밋을 마친다. |
| 5 | 메인 세션 | 게임 화면에 연결하고 실제 화면을 확인한다. |

## Codex 그림 세션이 지킬 것

- 기준 확인(`policy:start`)과 작업 폴더 준비는 메인이 마쳤다. git, npm, 검사 명령은 실행하지 않는다.
- [주인공은 그리지 않는다](../../docs/pixel/ART_RULES.md#주인공은-그리지-않는다-2026-12-25-사용자-결정). 3인칭이어도 마찬가지다. 손과 소매 대신 물건, 빈자리, 빛으로 은유한다.
- 원화는 이미지 생성 도구로 만든다. 코드로 그린 그림이나 임시 그림으로 대신하지 않는다. 도구가 없거나 실패하면 그대로 알리고 멈춘다.
- 만들기 전에 설명서의 해당 항목, [모든 그림에서 지킬 것](../../docs/game-2.0/revamp/6-art-briefs.md#모든-그림에서-지킬-것)과 [그림 기준](../../docs/pixel/ART_RULES.md)을 읽고 「먼저 열어 볼 그림」을 연다.
- 한 장에 후보 두 장을 보여 주고 사용자가 고를 때까지 다음 그림으로 넘어가지 않는다.
- 게임 코드와 기존 파일은 고치지 않는다. 그림을 작업 폴더로 옮길 수 있으면 `art-inbox/<항목 번호>-<후보 번호>.png`에 둔다. 옮길 수 없으면 만든 순서와 고른 후보만 알린다.
- 묶음을 마치면 항목 번호, 고른 후보, 최종 요청문, 참조한 그림을 표로 남긴다. 메인이 이 표로 제작 기록을 쓴다.

## 묶음별 지시문

### 1번 묶음 · 상한가 퇴근길

```text
handoff/features/v2-1-art-1.md의 「Codex 그림 세션이 지킬 것」을 따라 A1 상한가 퇴근길을 3안(큰 달)으로 만들어 줘.
요청문은 docs/screens/game-2.0/upper-limit-day/image-prompt.md의 3안이야.
src/assets/redesign/scenes/nightClear.png를 화풍 참조로 넣어.
후보 두 장을 보여 주고 내가 고를 때까지 멈춰.
```


### 2번 묶음 · 소개팅 상대 기준 그림

```text
handoff/features/v2-1-art-1.md의 「Codex 그림 세션이 지킬 것」을 따라 C1만 만들어 줘.
설명은 docs/game-2.0/revamp/6-art-briefs.md의 「상대의 모습」과 C1에 있고, src/assets/events/lifeBlindDateMeet.jpg를 참조로 넣어.
이 사람의 얼굴이 뒤 그림들의 기준이 돼. 후보 두 장을 보여 주고 내가 고를 때까지 멈춰.
```

### 3번 묶음 · 같은 사람이 나오는 그림

2번과 **같은 대화**에서 잇는다. 새 대화로 옮기면 C1 원화를 참조로 다시 넣는다.

```text
고른 C1을 참조로 넣고 C2부터 C5까지, 이어서 E1부터 E9까지 한 장씩 만들어 줘.
설명은 docs/game-2.0/revamp/6-art-briefs.md의 각 항목이야. 얼굴이 나오면 왼쪽 눈 밑의 점과 눈매를 C1과 맞춰.
한 장마다 후보 두 장을 보여 주고 내가 고르면 다음으로 넘어가.
```

### 그 밖의 묶음

묶음끼리 이어지지 않아 따로 열어도 된다. `<항목>`에 B1~B3, D1~D2, F1~F2, G1~G3, H1~H2, I1~I2, J1~J2, K1~K2 중 하나를 넣는다.

```text
handoff/features/v2-1-art-1.md의 「Codex 그림 세션이 지킬 것」을 따라 <항목>을 만들어 줘.
설명과 참조할 그림은 docs/game-2.0/revamp/6-art-briefs.md의 해당 항목에 있어.
한 장마다 후보 두 장을 보여 주고 내가 고르면 다음으로 넘어가.
```

생활 카드 70장은 마지막에 한다. 설명서의 표에서 열 장씩 끊어 같은 지시문을 쓴다.

## 메인이 그림을 받은 뒤 할 일

1. 고른 원화의 SHA-256을 구하고 설명서의 크기와 파일 이름으로 저장한다. 원화는 고치지 않고 크기와 형식만 바꾼다.
2. `docs/art/v2-1/<묶음>.md`에 도구, 원화 해시, 사용 권리, 대상 장면, 요청문 요지, 변환 과정을 적는다.
3. 실제 게임 화면을 캡처하고 `tests/fixtures/art/provenance.json`에 항목을 더한 뒤 `npm run test:assets`를 실행한다.
4. 한 묶음씩 커밋해 `codex/v2.1`에 합친다. 출처 목록이 한 파일이라 여러 묶음을 동시에 합치지 않는다.

`art-inbox/`는 원화를 잠시 두는 곳이고 커밋하지 않는다.

## 연결한 그림

### A1 상한가 날 퇴근길

- 원화 `art-inbox/A1-3.png` → `src/assets/redesign/scenes/specialLimitUp.png`(390×844). 기록은 [a1-upper-limit-day.md](../../docs/art/v2-1/a1-upper-limit-day.md). 사용자가 A1-4로 바꾸면 그 파일과 기록의 원본 SHA-256, 출처 목록의 해시만 바꾼다.
- 플레이어가 보는 것: 가진 종목이 상한가를 친 날 맑거나 흐리면 퇴근길에 큰 금빛 달과 별똥별이 뜬 골목이 나오고, 집에 오면 치킨 그림(`specialJackpot`, 대박 날과 같은 그림)이 이어진다.
- 앞뒤 맞춤(`src/data/scenes.ts`, `src/ui/sceneRedesign.ts`)
  - 겨울: 같은 원화에 겨울 색만 덧입힌다(`specialLimitUpWinter`).
  - 비·눈: 맑은 하늘 그림 위로 비가 내리지 않게 상한가 퇴근길을 맑거나 흐린 날로 한정했다. 비·눈 오는 날은 평소 날씨 골목(`nightRain`·`nightSnow`)이 나오고 집에서 치킨으로 이어진다.
  - 자가용: 차 안 맑은 밤(`nightClearCar`)이 나오고 집에서 치킨으로 이어진다.
- 확인: `npm run build:chapters && node tests/chapter-upper-limit-day-check.mjs`(실제 2.0 빌드, 390·320 폭, 퇴근길 18:17·집 21:05, 캔버스를 원화 후보와 픽셀로 견준다. 판을 고르려면 `clear,winter,rain,car,delay` 중 일부를 인자로 준다). 묶음 캡처는 [390](../../docs/screens/game-2.0/upper-limit-day/wired-390.jpg)·[320](../../docs/screens/game-2.0/upper-limit-day/wired-320.jpg)(왼쪽부터 봄 맑음 · 겨울 · 여름 비 · 자가용, 위 퇴근길 · 아래 집).
- 남은 일
  - 비·눈 오는 상한가 날과 자가용 퇴근은 퇴근길이 평소와 같다. 상한가임을 퇴근길에서 보여 주려면 비 오는 판·차 안 판 원화가 따로 필요하다(그림 할 일 후보).
  - 처음 화면을 여는 순간 원화를 받는 동안 장면 칸이 잠깐 비는 것은 모든 장면에 공통인 예전 동작이다. 다른 장면에서 넘어올 때는 이전 장면이 남아 빈 칸이 생기지 않는다(검사의 `delay` 판).

## 검수 상태

- 그림을 넣기 전 `npm run test:assets` 11개 통과(2026-12-25).
- A1(2026-12-25): `npx vitest run src/ui/sceneRedesign.test.ts` 등 관련 검사, `npx tsc --noEmit`, `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-upper-limit-day-check.mjs` 17장 통과. 독립 검수는 전이다.
