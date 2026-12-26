# 2.1 그림 제작 (Codex 그림 세션)

브랜치 `codex/v2.1-art-1` · 바탕 `codex/v2.1` · [그림 할 일](../../docs/game-2.0/revamp/5-art-todo.md) · [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md)

상태: A1 상한가 퇴근길(3안 큰 달, 후보 A1-3), C1 소개팅 상대(후보 C1-7), C6 결혼식의 해원(후보 C6-1), 후속인 C6-2 결혼식장에서 웃는 해원(세로 컷)과 C6-3 책상 위의 청첩장을 게임에 연결했다. A1의 1안(만세) 후보 두 장은 주인공의 소매가 옷장과 어긋나 쓰지 않는다.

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
- 확인: `npm run build:chapters && node tests/chapter-upper-limit-day-check.mjs`(실제 2.0 빌드, 390·320 폭, 퇴근길 18:12~·18:52~와 집 21:00~, 캔버스를 원화 후보와 픽셀로 견준다. 판을 고르려면 `dusk,summer,cloudy,night,winter,rain,rainWinter,car,carNight,carNightWarm,delay` 중 일부를 인자로 준다). 묶음 캡처는 [390](../../docs/screens/game-2.0/upper-limit-day/wired-390.jpg)·[320](../../docs/screens/game-2.0/upper-limit-day/wired-320.jpg)(판 순서대로, 위 퇴근길 · 아래 집. 하늘에 맞춘 규칙은 아래 「하늘·특별 장면 후속」).
- 남은 일
  - 비·눈 오는 상한가 날과 자가용 퇴근은 퇴근길이 평소와 같다. 상한가임을 퇴근길에서 보여 주려면 비 오는 판·차 안 판 원화가 따로 필요하다(그림 할 일 후보).
  - 처음 화면을 여는 순간 원화를 받는 동안 장면 칸이 잠깐 비는 것은 모든 장면에 공통인 예전 동작이다. 다른 장면에서 넘어올 때는 이전 장면이 남아 빈 칸이 생기지 않는다(검사의 `delay` 판).

### C1 소개팅 상대와 처음 마주 앉은 카페

- 원화 `art-inbox/C1-7.png` → `src/assets/events/blindDateFirst.webp`(900×400, 잘라 낸 곳 없음). 기록은 [c1-blind-date-first.md](../../docs/art/v2-1/c1-blind-date-first.md).
- 플레이어가 보는 것: 29세 소개팅 주말을 고르는 칸(「소개팅 나가기」)과 그 뒤 「같이 차 마시기」 카드에서 상대의 얼굴이 처음 나온다. 연결은 [소개팅 카드](../../src/data/blindDateCards.ts)의 `tea`, `weekend`, `reunion`.
- **임시**: 35세 「오랜만에 차 한 잔」(`reunion`)은 C2가 올 때까지 C1을 쓴다. 예전 `lifeBlindDateMeet.jpg`는 상대의 몸이 남성처럼 보였다. C2가 오면 `reunion`의 `art`만 바꾼다.
- `lifeBlindDateMeet.jpg`는 지우지 않았다. 남은 사용처는 마지막 장 「다시 펼친 메뉴판」(`closing-visit`, 설명서에서 C5가 맡는다)과 혼자 들른 「마지막으로 들른 카페」(`closing` alone) 두 곳이다.

### C6 결혼식에서 다시 만난 해원

- 원화 `art-inbox/C6-1.png` → `src/assets/events/lifeRomanceReunion.webp`(같은 이름으로 교체, 900×400, 잘라 낸 곳 없음). 기록은 [c6-romance-reunion.md](../../docs/art/v2-1/c6-romance-reunion.md). 얼굴은 설명서대로 위로 잘려 머리끝만 보인다.
- 나이 전환 컷 설명글을 「꽃과 찻잔이 놓인 결혼식장 원탁 건너편에 앉은 상대」로 바꿨다([나이 전환 컷](../../src/data/chapterInterludeClips.ts)).
- 이 그림을 쓰는 해원 카드와 글([이야기 문구](../../src/data/romanceStoryCopy.ts))
  - 「동기의 결혼식에 가기」(주말 장소 `reunion-wedding`), 67세 오래된 결혼식 사진, 35세를 돌아보는 컷: 글과 맞는다.
  - 「동기의 결혼식 초대」(`reunion-offer`): 청첩장을 받은 단계인데 결혼식장 탁자에 이미 해원이 앉아 있다. 예전 그림도 같은 자리였다(전부터 있던 어긋남).
  - 해원과 동네를 걷는 카드(`reunion-walk`): 걷는 글에 결혼식 그림이 나온다. 전부터 있던 어긋남이다. 둘 다 그림 할 일 후보.
- 35세를 돌아보는 컷은 세로 화면을 채우려고 가로 그림의 가운데만 남긴다(`object-fit: cover`, 지안의 `running` 컷도 같다). 그래서 해원은 손끝만 오른쪽 가장자리에 걸린다. 해원이 보이게 하려면 그 컷만 세로 그림을 따로 두거나 컷별 초점 위치를 공통 부품에 더해야 한다(이번 범위 밖, 메인 결정). → 아래 C6 후속에서 세로 그림으로 바꿨다.

### C6 후속 · 해원·지안 카드의 그림 맞추기

- 원화 `art-inbox/C6-2.png` → `src/assets/chapter-interlude/reunionWedding.webp`(다른 나이 전환 컷과 같은 195×422 WebP). 35세를 돌아보는 컷 `reunionWedding`이 이 파일을 쓰고, 설명글은 「결혼식장 원탁 건너편에서 웃는 해원」이다. 기록 [c6-2-reunion-wedding-portrait.md](../../docs/art/v2-1/c6-2-reunion-wedding-portrait.md). 공통 부품(`ChapterInterlude`)은 바꾸지 않았다.
- 원화 `art-inbox/C6-3.png` → `src/assets/events/lifeReunionInvite.webp`(900×400). 그림 키 `reunion-invite`를 이야기 묶음 그림 목록([데이터 타입](../../src/data/lifeStoryBundle.ts), [화면의 그림 지도](../../src/ui/lifeStoryBundle.ts))에 더하고 「동기의 결혼식 초대」(`reunion-offer`)에 연결했다. 기록 [c6-3-reunion-invite.md](../../docs/art/v2-1/c6-3-reunion-invite.md).
- 바꾼 카드([이야기 문구](../../src/data/romanceStoryCopy.ts), 그림 키만 바꿨다. 글·추첨·기록은 그대로다)
  - `reunion-offer` 「동기의 결혼식 초대」: `romance-reunion` → `reunion-invite`(청첩장).
  - `reunion-walk` 「오랜 친구 해원과 걷기」: `romance-reunion` → `park`(동네 공원). 주말 고르기의 작은 그림도 카드 그림을 따라 공원으로 바뀐다.
  - `running-walk` 「지안과 천천히 걷기」(「달리기 대신 시간을 맞춰 동네 걷기」): `romance-running` → `park`. 해원과 걷기와 같은 기준으로, 함께 달린 뒤처럼 보이는 운동화·물병 그림 대신 동네 공원을 쓴다.
- 그대로 둔 카드
  - 연락 카드(`messages`): 해원 `reunion-contact`, `reunion-distance`, `reunion-relationship`, 그 뒤 다시 온 연락, 45세 `reunion-midlife`, 55세 `reunion-retirement`, 지안 `running-second-offer`, `running-schedule`, `running-relationship`, 그 뒤 다시 온 연락, 35세 `running-reconnect`, 45세 `running-midlife`, 55세 `running-retirement`. 휴대폰 연락이라 글과 맞는다. 55세는 마지막 월급을 받은 날이라 사무실 책상도 맞는다.
  - `reunion-wedding`(C6), `running-first-run`·`running-second-run`·67세 `running-old-walk`(운동화 그림): 장소가 글과 맞는다.
- 맞는 그림이 없어 할 일로 남긴 것([그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md#c7-29세-동네-게시판의-달리기-모임-안내) C7~C10, [이미지 할 일](../../docs/game-2.0/revamp/5-art-todo.md) 3-1)
  - C7 `running-offer` 「동네에 달리기 모임이 생겼다」: 게시판 안내문 글인데, 지안을 만나기 전부터 물병 두 개가 놓인 운동화 그림이 나온다.
  - C8 지안을 돌아보는 컷 `running`: 가로 그림의 가운데만 남아 운동화 한 짝과 끈만 크게 보인다. 달리기라는 뜻은 통하지만 공원과 사람이 없어 세로 그림을 따로 둔다.
  - C9 67세 `reunion-old-photos` 「해원과 오래된 사진 보기」: 사진을 보는 글에 35세 그날의 결혼식장(C6)이 그대로 나온다.
  - C10 67세 연락 카드 `running-old-offer`, `reunion-old-offer`: `lifeMessages.jpg`의 사원증과 주식 차트가 은퇴 뒤와 맞지 않는다.

### C1·C6 확인

- `npm run build:chapters && node tests/chapter-romance-art-check.mjs`. 실제 2.0 빌드에 이야기 사실을 넣은 저장을 이어하기로 열고, 카드 그림이 다 들어왔는지(원본 900×400, `contain`이면 전체, 주말 고르기의 작은 그림은 공통 부품의 `cover`에서 소개팅 얼굴이 남는지)를 재고 390·320에서 캡처한다. 돌아보는 컷은 실제 `Stage`·`ChapterInterlude`에 그 컷과 자막을 넣어 본다. 판을 고르려면 `tea,weekend,reunion,invite,wedding,walk,runwalk,interlude,running` 중 일부를 인자로 준다. `walk`·`runwalk`는 주말 고르기에서 맡은 장소 버튼 안의 공원 그림(102×112)을, `interlude`는 세로 컷(195×422), `running`은 지안 컷의 가운데 자르기를 본다.
- 묶음 캡처 [390](../../docs/screens/game-2.0/romance-art/wired-390.jpg)·[320](../../docs/screens/game-2.0/romance-art/wired-320.jpg): 왼쪽부터 29세 같이 차 마시기 · 29세 주말 고르기 · 35세 오랜만에 차 한 잔 · 35세 동기의 결혼식 초대 · 35세 주말 고르기(결혼식) · 35세 주말 고르기(해원과 걷기) · 29세 주말 고르기(지안과 걷기) · 35세를 돌아보는 컷(C6-2) · 29세 지안을 돌아보는 컷.

### C2~C5 소개팅 상대의 35·45·67세

- 원화 C2-1 → `src/assets/events/blindDateReunion.webp`(900×400). 35세 「오랜만에 차 한 잔」(`reunion`)에 연결하고 C1 임시 사용을 뺐다([소개팅 카드](../../src/data/blindDateCards.ts)). 실제 2.0 빌드에서 1월 15일 18:05에 뜨며 눈 내린 저녁 창과 켜진 등이 맞는다. 기록 [c2-blind-date-reunion.md](../../docs/art/v2-1/c2-blind-date-reunion.md).
- C3-1 → `src/assets/events/blindDateQuestion.webp`(900×400). 35세 「앞으로도 만날까요」(`relationship`). 카드는 산책한 주말 다음 월요일 08:05 사무실에서 뜨고(`blindDateWindows`의 `relationship` 창이 `end.day`의 `TIME.preOpen`부터), 처음 뜨는 날은 2032년 1~2월이지만 답하지 않으면 판 끝(2033년 1월)까지 남는다. 그래서 [cardCopy](../../src/ui/blindDate.ts)가 보는 날의 계절로 그림을 고른다. 겨울(12~2월)은 C3-1, 3~11월은 예전 휴대폰 그림. 글은 월요일 아침에 온 메시지로 읽히게 모든 판에서 「주말에 같이 걸은 사람의 메시지다. “산책 때 하려던 말이 있어요. 우리 앞으로도 만날까요?”」다(독립 검수 후속, 아래 「검수 지적 후속」). 선택·기록은 그대로다. 시험 [blindDate.test.ts](../../src/ui/blindDate.test.ts)의 「35세 앞으로도 만날까요」. 브라우저 판 `question`·`question-v3`·`question-april`·`question-april-v3`. 캡처 [390](../../docs/screens/game-2.0/romance-art/question-390.jpg)·[320](../../docs/screens/game-2.0/romance-art/question-320.jpg)(왼쪽부터 예전 판 1월 · 새 판 2월 · 예전 판 4월 · 새 판 4월). [기록](../../docs/art/v2-1/c3-blind-date-question.md)
- C4-1, C5-1은 연결하지 않았다. 메인이 12월 27일 10시 이후 다시 받기로 정했다. 조건은 [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md#c4-45세-집-이야기) C4·C5의 「다시 받을 조건」 줄.
  - C4 「오랜만에 꺼낸 이야기」: 45세 4월 1일 18:00~4월 말. 4월 초 해 질 무렵, 창밖 움트는 가지로 다시 받는다. 「집을 알아본 뒤」는 화면을 보여 주는 글이라 C4 대상에서 뺐다.
  - C5 「다시 펼친 메뉴판」: 67세 11월 16일 18:00. 11월 중순 저녁, 눈 없음, 등이 켜진 같은 자리로 다시 받는다.

### C7~C10 지안·해원 카드 후속

- C7-1 → `src/assets/events/lifeRunningNotice.webp`, 그림 키 `running-notice`, 29세 `running-offer`(7월 저녁). [기록](../../docs/art/v2-1/c7-running-notice.md)
- C8-1 → `src/assets/chapter-interlude/running.webp`(195×422), 29세를 돌아보는 컷 `running`. 설명글도 바꿨다. [기록](../../docs/art/v2-1/c8-running-portrait.md)
- C9-1 → `src/assets/events/lifeReunionOldPhotos.webp`, 그림 키 `reunion-old-photos`, 67세 주말 장소 `reunion-old-photos`. [기록](../../docs/art/v2-1/c9-reunion-old-photos.md)
- C10-1은 연결하지 않았다. 창밖의 여름 수국이 9월 중순·10월 중순 09:00에 뜨는 두 연락 카드와 계절이 어긋난다. 두 카드는 지금처럼 `messages`(사무실 책상 휴대폰) 그림이다. 12월 27일 10시 이후 초가을 낮(창밖 국화나 물들기 시작한 잎)으로 다시 받는다.
- 그림 키 두 개는 [이야기 묶음 타입](../../src/data/lifeStoryBundle.ts)과 [그림 지도](../../src/ui/lifeStoryBundle.ts)에 함께 더했다. 글·추첨·기록은 바꾸지 않았다.

### B1~B3 경마와 의약품 속보

- B3-1 → `src/assets/events/drugSetback.jpg`(716×320). [사건 그림 표](../../src/data/eventArt.ts)의 `drugWith(...)`로 약병 그림을 쓰는 의약품 소식의 내리는 단계에만 붙였다. 오르는 단계와 사건 도감 칸은 그대로 `drugVial`이다. 기적의 물질(`saga-cure`)의 일부 효과·붕괴는 엘리베이터 그림에서, 새싹바이오 안전성 자료 요청(`clinical-safety-review.safety`)은 시세판에서 바꿨다. 속보 창(`EventModal`), 주말 요약(`BackView`), 결산 카드(`cardPhoto`)가 모두 `eventArtFor(template, stage)`로 고른다. 검사 [drugSetbackArt.test.ts](../../src/data/drugSetbackArt.test.ts)가 소식 단계의 주가 방향과 그림을 맞춰 본다. [기록](../../docs/art/v2-1/b3-drug-setback.md)
- B1-1 → `src/assets/weekend/race-win.webp`, B2-1 → `race-lose.webp`(1219×1290 그대로, WebP 86). [경마 화면](../../src/ui/WeekendRace.tsx)에 결과 단계 `outcome`을 더했다. 돈을 건 경주(`stake > 0`)만 마지막 말이 들어온 뒤(시작 약 5.0초) 1.8초 동안 `.weekend-race-scene` 안의 그림을 `cover`로 보이고 레인·버튼을 치운다. 관전은 지금처럼 곧바로 `onFinish`다. 주말 요약(`BackView`)은 그대로다.
  - 머리글: 결과 그림이 보이는 1.8초 동안 경주 때의 `.weekend-race-head`를 같은 자리·같은 스타일로 두고 글만 바꾼다. 적중은 「3번 푸른별, 1등!」 / 「+15,500원」, 낙첨은 「3번 푸른별이 1등」 / 「1번 바람결은 2위 · -5,000원」. 금액은 주말 요약의 경주 순손익과 같이 `signedWon(net)`·`tone(net)`(빨강·파랑)이고 조사는 `josa`로 붙인다. 그림 위에서 읽히도록 장면의 어둠(`.weekend-race-scene::after`)을 그대로 두고 `clip-path`로 위쪽 43%만 남긴다(아래쪽 어둠은 마권을 가려 뺐다. 새 색은 없다). 머리글은 결과 단계가 시작될 때 바로 바뀌어, 그림이 늦거나 오지 않아도 결과를 읽을 수 있다.
  - 결과가 저장되면 그림을 `<img>`로 그 자리에 숨겨 두고 `decode()`한다. 풀리기 전에는 달리던 장면(움직임 줄이기는 경마장 배경)을 그대로 두고, 풀리면 바꾼다. 요약으로 가는 시각은 결과 단계가 시작된 때부터 1.8초로 고정이라 그림이 늦거나 끝내 오지 않아도 넘어간다.
  - 「결과 바로 보기」(돈을 건 경주)와 움직임 줄이기도 같은 그림을 멈춘 채 1.8초. 화면을 누르거나 Enter·Space로 바로 넘긴다(처음 0.3초는 두 번 누름을 막으려고 받지 않는다). 새 버튼은 없다. 보이는 머리글은 `aria-hidden`이고, 화면 읽기 프로그램에는 숨긴 알림 한 번 「적중했어요. 1등은 3번 푸른별. 경주 순손익 +15,500원.」(낙첨은 「… 1번 바람결은 2위. 경주 순손익 -5,000원.」)으로 같은 내용을 알린다. 창 이름은 적중·낙첨이다.
  - 소리: 결승음(`raceFinish`, 약 0.5초)은 지금처럼 첫 말이 들어올 때(3.95초) 한 번 난다. 그림은 그보다 약 1.06초 뒤에 떠서 소리와 그림이 같이 나지는 않는다. 새 소리는 만들지 않았다. 결과 단계에 들어가면 발굽음은 멈추고 관중음은 이어진다. 바로 보기로 건너뛰면 지금처럼 결승음이 뒤늦게 나지 않는다.
  - 정산은 지금처럼 경주 전 저장 한 번이다. 그림 도중 새로고침하면 이어하기에서 주말 요약이 뜨고 현금·장부는 한 번만 바뀐다.
  - 검사: [weekend-race-play.mjs](../../tests/weekend-race-play.mjs)에 적중·낙첨·관전 제외·바로 보기·누르기·Enter·그림 도중 새로고침·늦은 그림(내려받기를 붙잡았다 풀기)·오지 않는 그림·움직임 줄이기를 더했다. 잰 시간은 결승 뒤 약 5.0초에 그림, 그림에서 요약까지 1.80~1.82초. 결과 확인에 머리글 글·자리·금액 색과 위쪽 어둠, 창 이름을 더했다. 전후 비교(결승 직후 / 변경 전 결과 / 변경 후 결과 / 1.8초 뒤 요약) [390](../../docs/screens/game-2.0/race-finish/compare-390.jpg) · [320](../../docs/screens/game-2.0/race-finish/compare-320.jpg). [기록](../../docs/art/v2-1/b1-b2-race-outcome.md)

### D1·D2 파산과 복귀

- D1-1 → `src/assets/redesign/scenes/specialBankrupt.png`, D2-1 → `specialRebuy.png`(모두 390×844). [특별한 때](../../src/ui/moments.ts)에 `bankrupt`·`rebuy`를 더하고 [장면 목록](../../src/data/scenes.ts)에 규칙 네 줄을 넣었다. 조건은 저장되는 재기 기록(`account.recovery.events`, 같은 나이만)과 `moments`에서만 읽는다. 이야기 2 「바닥에서 사흘」의 상태는 보지 않는다.
- 파산한 밤: 결산 확인으로 `bankrupt` 기록이 남은 시각부터 그날 자정까지, 쉬는 기간이어도 나온다. 비·눈 밤은 `specialBankruptRain`·`Snow`로 창 안에 날씨를 덧그린다(창 다각형은 `homeNight`와 같다).
- 다시 산 아침: 매수는 08:00~20:00에만 되므로 첫 재매수 뒤 첫 아침 07:00~07:30, 맑음·흐림에만 나온다. 비·눈이면 다음 아침으로 미룬다. `moments.rebuy`로 그날 아침만 이어지고 다음 날부터 평소다.
- 두 그림은 원룸이라 새 규칙 칸 `baseOnly`로 투룸 판에서는 평소 장면이 나온다([고르기](../../src/engine/scenes.ts)). 투룸에서 파산하면 장면이 없다.
- 결산 공유 카드는 도트 장면만 쓰므로 두 그림을 쓰지 않는다. 휴대폰 화면 값과 효과음은 비워 둔다.
- 검사: [recoveryMoments.test.ts](../../src/ui/recoveryMoments.test.ts), 실제 빌드 [chapter-recovery-scenes-check.mjs](../../tests/chapter-recovery-scenes-check.mjs). 기록 [D1](../../docs/art/v2-1/d1-bankrupt.md) · [D2](../../docs/art/v2-1/d2-rebuy.md).

### D3·D4 비 오는 아침 방

- D3-1 → `src/assets/redesign/scenes/wakeMorningRain.png`, D4-1 → `wakeMorningTwoRain.png`(모두 390×844). 35세 11-15 「월요일 아침에 또 비가 온다」 때 방에 노을빛과 햇살이 든다는 지적의 원인은 두 가지였다. 비 오는 아침 판(`wakeMorningRain…`)도 맑은 `wakeMorning` 원화로 이어졌고, 은행잎 철(10-20~11-10) 밖의 가을비와 겨울비는 비 규칙 자체가 없었다.
- [원화 고르기](../../src/ui/sceneRedesign.ts)에 `wakeMorningRain…` 계열을 새 원화로 보내는 두 줄과 창 영역 두 개(맑은 아침 방과 같은 값)를 더했다. [장면 목록](../../src/data/scenes.ts)에 계절 없는 비 규칙 `wakeMorningRain` 한 줄을 더해 가을·겨울 비 아침도 비 오는 방이다. 계절 판이 있는 날은 계절 판이 조건 수로 이긴다.
- 햇살·먼지·노을·고양이 움직임은 제품에 따로 그리는 효과가 없고 원화에 그려져 있다. 원화를 바꾸면 비 장면에서 꺼진다. 빗줄기는 기존 날씨 효과가 창 안에 그린다.
- 투룸 이름: 그동안 `Two`는 도트 판(`PXScenes`)이 있을 때만 붙었다. 집 장면은 `Two` 이름이 다른 원화로 이어질 때도 붙게 했다(`hasOwnVariantArt`). 전환 컷([ChapterInterlude](../../src/ui/ChapterInterlude.tsx))도 같은 판정을 쓴다.
- 잠들기 연출의 아침 컷과 주말 경마 뒤 미리 불러오기는 그동안 늘 `wakeMorning`이었다. 깨는 날 07:00 날씨가 비면 `wakeMorningRain`을 쓴다(`wakeScene`, [App](../../src/ui/App.tsx)). 계절 색·눈은 지금처럼 기본 방이다.
- 눈 오는 아침과 흐린 아침은 지금처럼 맑은 방 원화다(맡은 범위 밖).
- codex/v2.1(9322616)을 합치며 들어온 가을비 줄(`wakeMorningRainAutumn`, 계절 조건이 있어 계절 없는 비 줄보다 먼저)도 같은 비 오는 방 원화로 이어진다. 은행잎 철과 그 뒤의 가을비 모두 여름비와 같은 흐린 빛을 덧입는다.
- 검사: [rainMorning.test.ts](../../src/ui/rainMorning.test.ts), 실제 빌드 [chapter-home-scenes-check.mjs](../../tests/chapter-home-scenes-check.mjs). 기록 [D3](../../docs/art/v2-1/d3-rain-morning.md) · [D4](../../docs/art/v2-1/d4-rain-morning-two.md). 캡처 [전후 390](../../docs/screens/game-2.0/rain-morning/before-after-390.jpg) · [320](../../docs/screens/game-2.0/rain-morning/wired-320.jpg).

### D5~D8 집에 있는 낮

- D5-1 → `src/assets/redesign/scenes/homeDay.png`, D6-1 → `homeDayTwo.png`, D7-1 → `homeDayCloudy.png`, D8-1 → `homeDayCloudyTwo.png`(모두 390×844). 무직이거나 은퇴하면 평일 낮에도 장소가 집인데, 07:30 이후 집 규칙이 밤 그림뿐이라 오전 10시에도 밤 방이 나왔다.
- [장면 목록](../../src/data/scenes.ts)에 `homeDay`·`homeDayCloudy`·`homeDayRain`·`homeDaySnow` 규칙을 더했다. 07:30부터 해 질 때까지(겨울 17:30, 그 밖 18:30, 2026-12-25에 노을 규칙으로 바뀜, 아래 「급한 원화 24장」)이고, 밤 규칙(조건 최대 2개)보다 조건이 많아(시각·계절·날씨) 이긴다. 07:00~07:30 아침 방, 특별 장면(moment), 주말 장소, 이야기 카드 장소, 잠들기 연출은 그대로 먼저다. 출근하는 사람은 평일 19:00부터 집이라 이 규칙에 걸리지 않는다.
- [원화 고르기](../../src/ui/sceneRedesign.ts): 맑음은 `homeDay`, 흐림·비·눈은 `homeDayCloudy`, 투룸은 `Two`. 창 영역은 밤 판 값을 상수(`ONE_ROOM_GLASS`·`TWO_ROOM_GLASS`)로 묶어 함께 쓴다. 원화 비율이 화면과 약 1px 차이라 크기는 그대로 두었고, 밤 판과 반씩 섞어 창틀·블라인드·모니터가 겹치는 것을 확인했다.
- 밤에만 켜는 효과 코드는 따로 없다(창 불빛·스탠드는 원화에 그려져 있다). 낮 이름에 계절 말이 없어 계절 색·꽃잎·낙엽은 낮에 그리지 않고, 눈 낮만 기존 눈 색이 덧입혀진다.
- 표시 전용이다. 장면 이름은 그림과 장소 표시에만 쓰여 시세·저장·서버 재생과 life-v1·v2 판의 카드 추첨·글·기록에는 영향이 없다. 장소 이름은 그대로 「집」이다.
- 밝은 낮 그림 위에서도 시계·메뉴·알림 알약·계기판은 짙은 바탕이라 390·320 모두 읽힌다. 장면별 덮개는 넣지 않았다.
- 검사: [homeDay.test.ts](../../src/ui/homeDay.test.ts), [rainMorning.test.ts](../../src/ui/rainMorning.test.ts)(07:30 여름비가 이제 흐린 낮), 실제 빌드 [chapter-home-scenes-check.mjs](../../tests/chapter-home-scenes-check.mjs)의 67세 판. 기록 [D5](../../docs/art/v2-1/d5-home-day.md) · [D6](../../docs/art/v2-1/d6-home-day-two.md) · [D7](../../docs/art/v2-1/d7-home-day-cloudy.md) · [D8](../../docs/art/v2-1/d8-home-day-cloudy-two.md), 캡처 [전후 390](../../docs/screens/game-2.0/home-day/before-after-390.jpg) · [320](../../docs/screens/game-2.0/home-day/wired-320.jpg).

### E·G·H·I·K 합쳐진 이야기의 카드 그림

- 붙인 그림 14장(모두 `src/assets/events/<이름>.webp`, 900×400). 그림 키는 [이야기 묶음 타입](../../src/data/lifeStoryBundle.ts)과 [그림 지도](../../src/ui/lifeStoryBundle.ts)에 더했고, 이야기 파일은 `art:` 값만 바꿨다. 글·추첨·선택·기록은 그대로라 life-v1·v2 판도 그림만 바뀐다.
  - 돌아온 사람([returned.ts](../../src/data/stories/returned.ts)): E1 `returnedNightMessage` → `returned-contact`·`returned-contact-45`, E2 `returnedRainPark` → `returned-rain-ex`, E3 `returnedTableAlert` → `returned-seen`(식탁·카페 판), E4 `returnedBusStop` → `returned-rain-partner`, E5 `returnedUmbrellaLeft` → `returned-left`, E6 `returnedEmptySeat` → `returned-answer`(식당·카페 판), E7 `returnedParkAgain` → `returned-again`, E8 `returnedKeyRain` → `returned-rain-ex-45`.
  - 희망퇴직([earlyRetirement.ts](../../src/data/stories/earlyRetirement.ts)): G1 `retireOfferMeeting` → `retire-offer-meeting`, G2 `retireOfferNight` → `retire-offer-decide`(창밖 잎이 3월과 어긋나지만 이전 그림에도 같은 나무가 있어 메인이 받아들였다. 맨 가지 그림은 다시 받는다), G3 `retireOfferBox` → `retire-offer-last-day`.
  - 아버지의 통장([passbook.ts](../../src/data/stories/passbook.ts)): H1 `passbookBox` → `passbook-open`.
  - 인증방([proofRoom.ts](../../src/data/stories/proofRoom.ts)): I1 `proofRoomFeed` → 사기 방의 `proof-room-look`. 평범한 방 변형은 「한 종목은 파랗다」라 `art: 'messages'`를 적어 예전 그림을 지킨다.
  - 점심 내기([lunchBet.ts](../../src/ui/lunchBet.ts)): K1 `lunchBetPhones` → 제안·고르기 카드. 두 시 순위와 결과 카드는 메신저 글이라 기존 휴대폰 그림 `lifeMessages.jpg`(`messages`). K2를 저녁 집 그림으로 다시 받을 때까지 둔다.
- 붙이지 않은 것: E9(11월인데 여름 나무), H2(3월인데 초록 잎), I2(평일 오전 카드인데 밤 책상), K2(결과 카드는 대개 집 저녁인데 사무실 탕비실). H1은 12월 소포 카드에, I1은 다음 날 아침 공지 카드에 쓰지 않았다. 다시 받을 조건은 [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md#이야기-3--돌아온-사람)의 각 항목.
- 남은 어긋남(메모): E1 카드는 다음 날 20:30까지 남아 낮에 볼 수 있다. E6의 꽃병·레이스 받침이 소개팅 카페와 같아 해원과 간 식당 판에서 카페처럼 보일 수 있다. E7은 그날 날씨가 무작위라 비 오는 판(약 14%)에서 어긋난다. G3의 창밖이 17:30보다 늦은 푸른빛이다. K1 제안 글 한 판의 「줄을 서 있는데」는 식탁 장면과 조금 다르다.
- 검사: 재생 검사가 캡처 직전 [expectCardArt](../../tests/lib/story-art.mjs)로 카드 그림이 맞는 파일로 다 그려졌는지 본다. [returned-story-play.mjs](../../tests/returned-story-play.mjs)에 우산만 남는 `left` 경로를 더했다. 나머지는 [early-retirement-play.mjs](../../tests/early-retirement-play.mjs), [passbook-story-play.mjs](../../tests/passbook-story-play.mjs), [proof-room-story-play.mjs](../../tests/proof-room-story-play.mjs), [lunch-bet-play.mjs](../../tests/lunch-bet-play.mjs). [returnedStory.test.ts](../../src/engine/returnedStory.test.ts)의 그림 기대값을 새 그림으로 바꿨다. 기록 [stories-e-g-h-i-k.md](../../docs/art/v2-1/stories-e-g-h-i-k.md), 캡처 [돌아온 사람 390](../../docs/screens/game-2.0/story-art/returned-390.jpg) · [나머지 390](../../docs/screens/game-2.0/story-art/others-390.jpg) · [대표 320](../../docs/screens/game-2.0/story-art/cards-320.jpg).

### 검수 지적 후속(독립 검수 1차)

1. 저녁 카드 뒤에 아침 침실·검은 화면: **검사 도구 문제.** 검사가 시각을 한 번에 건너뛰면 그 사이 잠드는 연출(약 8.9초, `.night` 막과 아침 방 `wakeScene`)과 장면 전환 막(`.cover`, 0.42초)이 도는 동안 캡처했다. 같은 저장을 실제 시간으로 흘려 도달하면 저녁 방이 깔린다. 카드 캡처 전에 [settleScene](../../tests/lib/story-art.mjs)으로 `.hud-right`가 있고 두 막이 걷힌 상태를 세 번 연속 확인한다([limited-draw-play.mjs](../../tests/limited-draw-play.mjs)도 같다).
2. 경마 머리글: 첫 말이 결승선에 닿는 3.95초에 「경주가 시작됐어요」를 「결승선을 지났어요」로 바꾼다([WeekendRace](../../src/ui/WeekendRace.tsx)의 `crossed`). 결과는 이때 알리지 않고, 화면 읽기 알림은 지금처럼 결과 단계에 한 번이다. [weekend-race-play.mjs](../../tests/weekend-race-play.mjs)가 바뀌는 시각(3.7~4.7초), 그때 결과·알림이 비어 있는지, 결과 유지 1.8초 중 탭을 숨겼다 돌아올 때 정산 한 번·결과음 없음(숨긴 탭은 소리를 내지 않는다)·결승음 한 번을 본다.
3. 「앞으로도 만날까요」(`relationship`, 35세)와 29세 `connection`: 둘 다 산책한 주말 다음 월요일 08:05 사무실에서 열려 글을 메시지로 바꿨다([blindDateCards.ts](../../src/data/blindDateCards.ts)). 상대가 존대로 말하던 대로 맞췄다. 나머지 연애 카드(점심 12:30, 저녁 약속 18:00, 08:05 연락, 은퇴 뒤 아침·평일 오전, 지안·해원 카드)는 열리는 시각·장소와 글이 맞아 그대로 두었다. 실제 카드는 `romanceStoryCopy`가 아니라 `blindDateCards`에 있다.
4. 주말 장소 창: 줄이 넷이어도 목록이 끝까지 내려가 마지막 줄 전체가 보이고 눌린다(390·320). 다만 「월요일로 넘기기」에서 Tab으로 첫 줄로 돌아갈 때 목록이 따라 올라가지 않아 초점이 가려졌다. 공용 초점 가두기 [keepTabInside](../../src/ui/dialogFocus.ts)가 순환으로 옮긴 칸을 창 안의 스크롤 목록 안으로 보이게 한다(작은 화면의 무대 축소 배율을 되돌려 계산). 디자인은 그대로다. 이 도우미를 쓰는 창 모두에 해당하지만 순환할 때만, 창 안의 스크롤 목록만 움직인다.
5. 검사 도구
   - [chapter-romance-art-check](../../tests/chapter-romance-art-check.mjs): 같은 날 창의 끝을 날짜만으로 비교하던 `>=`를 시각 비교로 고쳤다.
   - home-scenes `rain-morning-two-390` 「원화 undefined」와 recovery `bankrupt-next` 멈춤: 두 검사가 동시에 돌며 9400~9799 중 같은 디버깅 포트를 골라, 늦게 뜬 크롬이 포트를 못 열고 검사가 먼저 뜬 남의 크롬에 붙었다(home 캡처에 recovery 저장이 보였다). [chrome.mjs](../../tests/lib/chrome.mjs)의 `launch`가 늘 `--remote-debugging-port=0`으로 크롬이 빈 포트를 고르게 하고, 그 크롬이 프로필 폴더에 적은 `DevToolsActivePort`로만 붙는다. 단독 실행에서 둘 다 통과하며 파산 다음 날 밤(1월 23일 20:45)은 `homeNight`다.
   - [chapter-market-news-watercolors-check](../../tests/chapter-market-news-watercolors-check.mjs) 첫 케이스 0건: 검사가 쓰는 날짜별 발표(1월 29일 발열 시험 탈락, 2월 27일 로봇 수주 등)는 구판 회복 시장 `recoveryLifeMarkets[0]`의 확정 대본인데, 12월 16일부터 바로 시작이 판마다 시드로 새 시장을 만들어 그 날짜에 발표가 없는 판이 대부분이었다. 다른 고정 시장 검사처럼 그 시장으로 저장을 직접 만든다. 제품 동작은 그대로다.

### 급한 원화 24장 (2026-12-25)

- 원화와 파일 · 기록
  - 집 겨울 낮·노을 D9~D12 → [기록](../../docs/art/v2-1/d9-d12-home-winter-dusk.md)
  - 아침 골목 L1·L2 → [기록](../../docs/art/v2-1/l1-l2-morning-alley.md)
  - 겨울 경마 B4~B6 → [기록](../../docs/art/v2-1/b4-b6-race-winter.md)
  - 이야기 카드 C4-2·C5-2·C10-2·E9-2·E10-1·E11-2·E12-1·G2-2·H2-2·I2-3·J3-1·K2-2 → [기록](../../docs/art/v2-1/story-cards-second.md)
  - 휴대폰·고지서 N1-2·N2b-2·N3-2 → [기록](../../docs/art/v2-1/n1-n3-phone.md)
  - N1·N2b·N3·I2·E11은 처음 받은 판의 화풍이 기존 그림과 달라 한 번 더 받았다. 다시 받은 원화는 `art-inbox/cards2/`에 있다.
  - 노을 방 D11·D12는 붉은 기를 줄인 교체본 D11-2·D12-2로 바꿨다(2026-12-26, `npm run art:v21 -- D11-2 D12-2`). 전후 비교는 [dusk-before-after.jpg](../../docs/screens/game-2.0/home-day/dusk-before-after.jpg).
- 변환: `npm run art:v21 [-- 원화 이름 ...]`([표](../../scripts/art/import-v21-art.mjs)). 크기와 형식만 바꾸고 출처 목록과 기록의 원본 SHA-256을 갱신한다. 원화가 같은 이름으로 바뀌면 다시 돌린다.
- 고르는 규칙
  - 집
    - 맑은 날: 낮 방은 그 계절 노을 시작까지, 노을 방(D11·D12)은 노을 시작부터 끝까지다. 노을은 봄·가을 17:50~18:40, 여름 18:40~19:40, 겨울 16:50~17:40이다.
    - 흐림·비·눈: 노을 없이 노을 끝까지 흐린 낮 방이다.
    - 겨울(12~2월): 맑은 낮은 D9·D10이다.
    - 여름 19:00~19:40에 퇴근해 집에 오면 노을 방이다.
  - 거리 카드와 퇴근길: 아래 [하늘 판](#하늘-판-집골목차-2026-12-26)의 표를 따른다. 아침 골목 L1·L2는 봄·여름·가을 해 뜬 뒤(05:00)~09:00의 맑음·흐림(L1)과 비(L2)다.
  - 휴대폰·고지서([phoneArt.ts](../../src/ui/phoneArt.ts)): 열린 시각과 장소로 고르며, 카드가 열려 있는 동안에는 그림을 바꾸지 않는다.
  - 겨울 경마: 12~2월에 경마장 배경과 승패 컷을 겨울 판으로 쓴다([WeekendRace](../../src/ui/WeekendRace.tsx)).
  - 카드별로 고른 판은 각 기록의 표에 있다.
    - C4: 교제 판만
    - C5: 함께 간 판만
    - I2: 사기 방만
    - E11: 식당 판만
    - K2: 결과 카드만
  - 그림 키 변경은 표시 전용이다. 시세, 카드 추첨, 글, 저장, life-v1·v2 판은 바뀌지 않는다.
- 미리 받기: `soonScene`이 20분 뒤 장면을 미리 받고, 그림이 다 받아지기 전에는 이전 프레임을 둔다([sceneRedesign](../../src/ui/sceneRedesign.ts)). 노을·아침 경계에서 엉뚱한 그림이 깜빡이지 않는다.
- 생활 카드
  - 처음 받은 원화 23장은 화풍이 달라 넣지 않았다. 다시 받은 70장을 모두 붙였다(2026-12-26). first-checkup·checkup-two-stars·font-max·used-washer-walks·house-robot-trial은 교체본이다.
  - 이제 자기 그림이 없는 V3 카드 23장은 모두 빌려 쓰는 수채화를 쓴다. 도트 카드는 남지 않았다. 그래서 `tests/life-cards-v3-check.mjs`의 나이별 도트 경우는 남은 카드가 있을 때만 돈다.
  - 모음 [all-cards.jpg](../../docs/screens/game-2.0/life-cards/all-cards.jpg), 실제 카드 화면 [390](../../docs/screens/game-2.0/life-cards/cards-390.jpg)·[320](../../docs/screens/game-2.0/life-cards/cards-320.jpg).
  - 구조
    - [lifeCardArt.ts](../../src/ui/lifeCardArt.ts)는 `src/assets/events/cards/<카드 id>.webp`가 있으면 그 그림을 쓴다. 없으면 지금처럼 기존 그림이나 도트 기호를 쓴다.
    - 그림 설명은 카드 데이터의 `draw`다. 설명서 표에 맞춰 고쳤다([lifeCardsV3.ts](../../src/data/lifeCardsV3.ts)).
  - 변환: `npm run art:cards [-- 카드 id ...] [--except 카드 id,...]`([스크립트](../../scripts/art/import-life-cards.mjs))
    - 기본 입력은 `art-inbox/cards2/`이고, 카드 이름이 아닌 PNG는 건너뛴다.
    - webp, 기록 `docs/art/v2-1/life-cards.md`, 출처 항목을 함께 만든다.
    - 캡처 `docs/screens/game-2.0/life-cards/cards-390.jpg`가 있어야 `test:assets`가 통과한다. 찍는 순서는 스크립트가 알려 준다.
- 남은 문제
  - 겨울 밤 집 창밖에는 초록 나무가 보인다(기존 문제).
  - 주말 장소 고르기 카드의 작은 경마장 그림(`racecourse-card`)은 겨울 판이 없다.
  - N1-2·N3-2의 창밖에 초록 나무가 조금 보인다. 1월 아침 카드에서는 계절이 어긋나 보일 수 있다.
  - C4는 18:00에 열려 퇴근길에서 먼저 보일 수 있다. 그림은 집 식탁이다.

### 하늘 판: 집·골목·차 (2026-12-26)

- 문제: 봄 18:07 퇴근길은 한밤인데 집에 오면 18:40까지 노을이었다. 11~17시 거리 카드는 밤 골목이었다. 차를 사면 맑은 밤에도 비가 왔다(`nightClearCar.png`에 비가 그려져 있다).
- 원화와 파일: L3~L11, V1~V6, D13·D14, N1-3·N3-4·N3-5. 새 파일로만 넣었고 기존 원화는 덮어쓰지 않았다. 기록은 [하늘 판](../../docs/art/v2-1/sky-alley-car.md), [D13·D14](../../docs/art/v2-1/d9-d12-home-winter-dusk.md), [N1-3·N3-4·N3-5](../../docs/art/v2-1/n1-n3-phone.md)에 있다. 변환은 `npm run art:v21 -- L3-1 L4-1 L5-1 L6-1 L7-1 L8-1 L9-1 L10-1 L11-1 V1-1 V2-1 V3-1 V4-1 V5-1 V6-1 D13-1 D14-1 N1-3 N3-4 N3-5`로 한다.
- 하늘 구분: [skyAt](../../src/engine/scenes.ts)
  - 해 뜨기 전(봄·여름·가을 05:00, 겨울 07:30)과 노을 끝 뒤는 밤이다.
  - 맑은 날 노을 시간은 노을이다(집과 같은 `DUSK` 표).
  - 그 밖은 낮이다. 흐림·비·눈은 노을 끝까지 낮이다.
  - 걷는 퇴근길, 차 안 퇴근길, 거리 카드, 집이 같은 값을 쓴다.
- 골목: [DAY_STREETS·dayStreetRules](../../src/data/scenes.ts)
  - 낮·노을 줄은 표의 이름을 쓴다(`morningAlley`, `dayAlley`, `dayAlleyCloudy`, `dayAlleyRain`, `dayAlleySnow`, `duskAlley`, 뒤에 계절, 물린 날은 Bad).
  - 밤 골목 줄은 `sky: ['night']`로 밤에만 뽑힌다. `sky`는 점수에 들지 않고 문으로만 쓴다.
  - 특별일 덧그림: 은행잎은 Autumn, 연말은 Xmas·WinterXmas다. 이름이 하던 일을 낮·노을 줄에서도 그대로 한다.
  - 편의점 18:35~18:50, 순간 장면(상한가·월급날 등), 특별 장면 우선순위는 바꾸지 않았다.
- 차: [skyArt.ts](../../src/ui/skyArt.ts) `SKY_ART`가 장면 이름을 원화로 바꾼다. [App.tsx](../../src/ui/App.tsx)의 `variantScene`은 원화가 있을 때만 Car를 붙인다([hasVariantArt](../../src/ui/sceneRedesign.ts)).
  - 맑은 낮 V3, 노을 V2, 흐림·눈 낮 V6, 비 오는 낮 V4, 밤 V1, 겨울·눈 밤 V5다.
  - 비 오는 밤은 `nightClearCar.png`(비가 그려진 그림)를 `carNightRain`이라는 이름으로 쓴다.
  - `nightRainCar.png`는 차 안이 다른 차라 더는 불러오지 않는다. 파일은 지우지 않고 남겨 두었다.
- 겨울 판(12~2월):
  - 골목은 L3(낮), L4(흐림·눈 낮), L10(비 낮), L11(노을), L7(밤·눈 밤), L9(비 밤)이다.
  - 흐림·비·눈 낮의 집은 D13(원룸)·D14(투룸)다. 눈은 봄·가을에 와도 겨울 판을 쓴다.
  - 겨울 아침 휴대폰은 N1-3, 아침 고지서는 봄·여름·가을 N3-4, 겨울 N3-5다. N3-2는 고지서가 백지라 쓰지 않는다. N3-3도 쓰지 않는다.
- 원화가 없으면 `SKY_ART`의 `fallback`을 따라 지금 있는 원화로 물러난다. 지금은 모두 있다. 빠진 원화는 [skyScenes.test.ts](../../src/ui/skyScenes.test.ts)와 `test:assets`가 이름을 띄우며 실패한다.
- 검사
  - [skyScenes.test.ts](../../src/ui/skyScenes.test.ts): 4계절×4날씨×05:00~26:00(10분 간격)에서 거리 카드(평소·물린 날), 걷는 퇴근길, 차 안 퇴근길, 원룸·투룸 집의 원화 하늘이 `skyAt`과 같은지 본다. 은행잎·연말, 빠진 원화, 물러나기, `nightRainCar`도 본다.
  - [streetScene.test.ts](../../src/engine/streetScene.test.ts): 시각별 골목 이름을 본다.
  - 모아 보기: [sky-390.jpg](../../docs/screens/game-2.0/street/sky-390.jpg). 위부터 집, 걷는 퇴근길, 차 안이다. 게임과 같은 `pickScene`과 `paintPixelScene`으로 그린다. 다시 찍으려면 `node docs/screens/game-2.0/street/sky-capture.mjs`를 실행한다.
- 남은 문제
  - V2·V3·V4·V6과 비 오는 밤 차 안(`nightClearCar.png`)은 창밖 나무가 초록이다. 겨울 낮·노을·흐림·눈·비 오는 밤에는 계절이 어긋난다. 겨울 판은 V5(밤)만 있다.
  - 상한가·월급날 같은 퇴근길 순간 장면은 밤 그림이다. 그런데 순간 점수가 커서 낮·노을에도 먼저 나온다. 예를 들어 `specialLimitUpCar`는 18:12에도 맑은 밤이다.
  - 꽃잎·낙엽·비·눈 덧그림은 낮 골목에도 화면 전체에 깔린다. 연말 꼬마전구는 좌표가 고정돼 있어 L 연작의 구도에서만 맞는다.
  - 기존 `dayAlley.webp`(09:00~노을 전, 봄·여름·가을 맑은 낮)는 L 연작과 구도가 조금 다르다.
  - 휴대폰 아침 판은 겨울에도 05:00부터 고른다. 해 뜨는 시각 표를 쓰지 않는다.

### 하늘·특별 장면 후속 (2026-12-26)

메인이 `sky-390.jpg`, 상한가 묶음, 생활 카드 캡처와 원화를 보고 정한 일이다. 위 「하늘 판」의 남은 문제 가운데 상한가 순간 장면의 하늘, 덧그림, 꼬마전구, 휴대폰 아침 판을 풀었다. 기록은 [하늘 판](../../docs/art/v2-1/sky-alley-car.md)에 있다.

- 받는 중인 원화 8장: V7-1~V11-1(겨울 차 안), A1-5(노을 속 큰 달), A1-6(겨울 밤 큰 달), S1-1(비 안 오는 월급날 책상). [skyArt.ts](../../src/ui/skyArt.ts) `SKY_ART`에 `pending: true`로 이름과 자리를 먼저 넣었고, 파일이 없으면 `fallback` 그림이 나온다. [import-v21-art.mjs](../../scripts/art/import-v21-art.mjs)에도 이름을 넣었다. 원본이 없는 이름은 「원화가 아직 없어 건너뜀」으로 넘어간다.
- 상한가 퇴근길: [scenes.ts](../../src/data/scenes.ts)의 `specialLimitUp`·`specialLimitUpWinter`는 `sky: NIGHT`로 밤에만 뽑힌다. 맑은 날 노을은 `specialLimitUpDusk`(`art: 'specialLimitUpDusk'`)다. `art`가 있는 줄은 그 원화가 있을 때만 고른다([SHOWN_SCENES](../../src/ui/sceneRedesign.ts), App.tsx의 세 곳). 그래서 A1-5가 오기 전에는 평소 노을 골목이고, 특별 장면으로 남지 않아 결산 사진도 평소 장면이다. 낮 하늘(여름 18:00~18:40)과 흐린 날 노을 끝 전도 평소 골목이다. 집의 치킨은 그대로다.
- 월급날: `specialPayday` 줄을 퇴근길에서 집의 밤(`place: 'home'`, `sky: NIGHT`, 12:00~30:00)으로 옮겼다. 비 오는 날은 지금 원화(겨울은 겨울 색), 비 안 오는 날은 S1-1(`specialPaydayClear`·`…ClearWinter`), 눈 오는 날은 S1-1에 창 안 눈(`specialPaydaySnow`, 받는 중이라 창 자리는 S1-1이 오면 정한다). S1-1이 오기 전에는 비 오는 날에만 나온다. 투룸은 같은 그림이다. 결산 사진 설명은 「월급 들어온 밤」(내가 정한 문구). 07:00 월급 알림과 퇴근길은 평소 장면이다. 다른 특별한 때와 겹치면 `moments.ts`의 순서 그대로다.
  - [Opening.tsx](../../src/ui/Opening.tsx)의 월급날 컷과 [guide.ts](../../src/data/guide.ts)의 「25일, 월급이 들어왔다.」는 장소·시각을 말하지 않아 집 책상 그림과 어긋나지 않는다. 바꾸지 않았다.
  - [special.src.html](../../docs/pixel/special.src.html) 시안 페이지는 아직 월급날을 「퇴근길 18:20」으로 설명하고 `payday-car` 판도 있다. 도트 판 `specialPaydayCar`·`specialPaydayWinterCar`([scene-special.js](../../docs/pixel/scene-special.js))는 이제 불리지 않지만 지우지 않았다.
- 덧그림([sceneRedesign.ts](../../src/ui/sceneRedesign.ts) `drawWeather`): 비가 그려진 원화(`RAIN_DRAWN`)에는 비를 덧그리지 않는다. 창 자리를 모르는 특별 장면에는 날씨를 그리지 않는다. 눈송이는 그늘 한 칸과 2칸 송이를 더해 L4에서도 보인다(기존 눈 색과 잉크색만 쓴다). 연말 꼬마전구는 `XMAS_EAVES`의 원화별 처마 자리에만 걸고, 표에 없는 원화에는 그리지 않는다.
- 휴대폰 배경([phoneArt.ts](../../src/ui/phoneArt.ts)): 아침 판은 `SUNRISE` 뒤부터다. 겨울 07:30 전은 밤 판이다.
- `dayAlley.webp`는 이미 제품에 있던 그림이고 같은 가게·같은 골목이라 그대로 둔다(메인 결정).
- [asset-quality-play.mjs](../../tests/asset-quality-play.mjs): `beginChapter(…, true)`가 v1 판(무작위 씨앗)을 열어 「철벽방산, 전차 400대 9조 원 수출 계약」을 못 찾았다. 게임과 같은 `'seeded-v3'` 판을 씨앗 0으로 고정해 연다. 그 판에도 이 기사가 있다(2026-02-09 18:17, 다음 날 13:29에 연다). 날씨 판(비 오는 아침 방, 비 오는 겨울밤 차, 맑은 겨울밤 차, 눈 오는 밤 차)은 판에서 날짜를 찾는다. 비 오는 겨울밤 차는 원화에 비가 그려져 덧그림이 없는지(캔버스가 2초 동안 그대로인지), 눈 오는 밤 차는 창 안에만 눈이 내리는지 본다. 기사 그림의 크기·대체 글·연결 확인은 그대로다. 비 오는 아침 방은 이제 D3 원화(`wakeMorningRain`)가 응답하는지 본다. 이어한 시각에 생활 카드가 열려 있으면(새 판 2월 20일 18:30의 「월말 표의 마지막 줄」 등) 다 닫힐 때까지 닫기 단추를 누른 뒤 장면을 본다.
- 원화가 오면 할 일 (2026-12-26 마침, 아래 「받는 중이던 원화 24장 연결」)
  1. `npm run art:v21 -- V7-1 V8-1 V9-1 V10-1 V11-1 A1-5 A1-6 S1-1`(온 것만).
  2. `SKY_ART`에서 그 줄의 `pending`을 지운다. 지우지 않으면 `skyScenes.test.ts`와 `test:assets`가 실패한다.
  3. 겨울 차 안은 `WEATHER_WINDOWS`의 앞유리(`CAR_GLASS`)와 `RAIN_DRAWN`(V10·V11에 비가 그려졌는지), `XMAS_EAVES`(처마가 보이는 판인지)를 원화로 다시 본다. S1-1은 눈 오는 밤의 창 자리를 `WEATHER_WINDOWS`에 넣는다.
  4. `sky-capture.mjs`, `chapter-upper-limit-day-check.mjs`(A1-5가 오면 `dusk`·`car` 판의 기대 원화를 `specialLimitUpDusk`·`carDusk`, 특별 장면 줄로 바꾼다), `asset-quality-play.mjs`를 다시 돌리고 390·320 캡처를 연다.

### 겨울 방·사무실과 사무실 카드 자리 (2026-12-26)

게임이 1월에 시작해 첫 화면의 겨울밤 방 창밖에 초록 나무가 보이고, 사무실에서 연 월말 표·명세서 카드에 밤의 집 책상이 나왔다. 원화 10장(H1~H7, O1~O3)은 받는 중이고 자리만 준비했다. 설명은 [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md#겨울-방사무실과-사무실-카드-10장-2026-12-26)에 있다.

- 장면 이름([scenes.ts](../../src/data/scenes.ts)): 겨울 맑은 노을 방은 `homeDuskWinter`, 겨울 비 오는 밤은 `homeNightRainWinter`, 겨울 눈 오는 아침은 `wakeMorningSnowWinter`, 겨울의 책상 아래 폰은 `deskSneakWinter`를 더했다. 겨울 비 오는 아침은 위의 `wakeMorningRain`이 그대로 이긴다. 겨울이 아닌 눈 아침은 `wakeMorningSnow` 그대로다.
- 원화 자리([skyArt.ts](../../src/ui/skyArt.ts) `SKY_ART`, 모두 `pending`·`winter: true`): 겨울밤(맑음·흐림·비·눈) H1·H2, 겨울 노을 H3·H4, 겨울 07:00~07:30 새벽(맑음·흐림·눈) H5·H6, 겨울 사무실(아침·낮·저물녘·책상 아래 폰, 날씨 무관) H7. 파일이 없으면 `fallback`(지금 그림)이고, 빛도 지금과 같다(노을 방은 덧입히는 빛이 없고, 겨울 사무실은 원화가 오기 전 겨울 푸른 빛, 책상 아래 폰은 겨울에 이 빛이 새로 얹힌다).
- 빛과 덧그림([sceneRedesign.ts](../../src/ui/sceneRedesign.ts) `sceneTint`): 사무실의 아침·저물녘 빛은 겨울 원화가 와도 남는다. 창 자리(`WEATHER_WINDOWS`)는 원본과 같게 넣었다. 사진 장면의 덧그림은 빛과 날씨(창 안)뿐이라 새벽 판에 햇살·먼지가 겹치지 않는다.
- 상한가 차 안: 밤은 평소 밤 차와 같은 원화다. 겨울은 `carNightWinter`(V5), 봄·가을은 `carNight`(V1). 예전에는 대리운전용 맑은 밤 차 그림(`nightClearCar` 이름, 비 없음)이 나왔다. 상한가 노을의 겨울 차 안은 생기지 않는다(겨울 노을은 18:00 퇴근 전에 끝나고, 노을 줄은 봄·여름·가을만 있다). `specialLimitUpDusk…Car`는 `carDusk`(V2)로 잇는다.
- 사무실 카드([phoneArt.ts](../../src/ui/phoneArt.ts), [lifeCardArt.ts](../../src/ui/lifeCardArt.ts)): 월말 표 카드 다섯 장(`isCareerStep`)은 사무실에서 해 뜬 뒤 17:30 전이면 O1, 그 밖은 지금 고지서 규칙. 진짜 고지서 카드는 바뀌지 않는다. 명세서 그림 카드(`lifeFinance` 여섯 장)는 사무실 낮 O2, 집에서 해 뜬 뒤~노을 전 O3, 그 밖은 지금 그림. 생활 카드 창은 연 때의 그림을 열려 있는 동안 둔다(`LifeCardModal`의 `artAt`). 그림 파일이 없으면 지금 그림과 지금 대체 글이다. 카드 글과 추첨은 바꾸지 않았다.
- 시험: [skyScenes.test.ts](../../src/ui/skyScenes.test.ts)(겨울 방·사무실), [officeCardArt.test.ts](../../src/ui/officeCardArt.test.ts)(원화가 온 뒤를 흉내 낸 O1~O3), [phoneArt.test.ts](../../src/ui/phoneArt.test.ts)·[lifeCardArt.test.ts](../../src/ui/lifeCardArt.test.ts)(오기 전), [homeDay.test.ts](../../src/ui/homeDay.test.ts)(원화 유무로 기대값이 바뀐다). 캡처는 [sky-capture.mjs](../../docs/screens/game-2.0/street/sky-capture.mjs)의 세 번째 장 `sky-winter-390.jpg`(집·투룸·사무실 × 겨울 07:10·09:00·13:40·17:00·21:00, 월말 표·고지서·명세서 카드 × 사무실 14:00·17:40, 집 09:00·21:00)다. `SKY_SHOTS=<폴더>`로 다른 곳에 찍을 수 있다. 사무실 줄의 07:10·21:00 칸은 출근 시간 밖이라 게임에는 나오지 않는다.
- 원화가 오면 할 일 (2026-12-26 마침, 아래 「받는 중이던 원화 24장 연결」)
  1. 원본을 `art-inbox/cards2/`에 두고 `npm run art:v21 -- H1-1 H2-1 H3-1 H4-1 H5-1 H6-1 H7-1 O1-1 O2-1 O3-1`(온 것만). `art-inbox/` 바로 아래의 H1-1·H2-1은 통장 상자 이야기 카드 원본이라 덮어쓰지 않는다.
  2. `SKY_ART`에서 H 줄의 `pending`을 지운다. O1~O3는 파일만 있으면 바로 쓰인다.
  3. 창 자리(`WEATHER_WINDOWS`)가 새 원화와 맞는지 본다. 비 오는 겨울밤과 눈 오는 겨울 새벽은 창 안에만 날씨가 그려져야 한다.
  4. `sky-capture.mjs`를 돌려 `sky-winter-390.jpg`를 열고, `chapter-home-scenes-check`·`chapter-upper-limit-day-check`로 실제 빌드를 본다.

### 날씨별 사무실과 새 판 카드 그림 (2026-12-26)

사무실은 하루에 가장 오래 보는 화면인데 비 오는 날에도 창밖이 맑았다. 원화 6장(W1~W6)은 받는 중이고 자리와 장면 규칙만 준비했다. 설명은 [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md#날씨별-사무실-6장-2026-12-26)에 있다. 위 장의 「H7은 날씨 무관」은 이것으로 바뀌어, H7은 겨울 맑은 날의 아침·낮·책상 아래 폰만 쓴다.

- 장면 규칙([scenes.ts](../../src/data/scenes.ts)): 흐림 `dayOfficeCloudy`, 비 `dayOfficeRain`(봄·여름·가을), 겨울 흐림 `dayOfficeCloudyWinter`, 겨울 비 `dayOfficeRainWinter`, 겨울 눈 `dayOfficeSnow`, 책상 아래 폰은 `deskSneakCloudy`·`…Rain`·`…CloudyWinter`·`…RainWinter`·`deskSneakSnow`. 날씨 줄은 조건 2개(계절·날씨)라 계절 줄·은행잎 줄(조건 1개)을 이긴다. 책상 아래 폰 날씨 줄은 3개다. 화장실 칸(`officeStall`)에 날씨 4개를 더해 같은 점수에서 위에 있는 화장실이 이긴다.
- 아침·저물녘 빛: 아침 사무실(08:00~11:00)은 맑은 날만이다. 어느 계절이나 해 뜬 뒤라 `SUNRISE`와 맞다. 저물녘 사무실은 16:30~18:00에서 `sky: ['dusk']`(맑은 날의 `DUSK` 시각)로 바꿨다. 봄·가을은 17:50~18:00, 겨울은 16:50~17:40(W5 `duskOfficeWinter`), 여름은 사무실 시간에 노을이 없어 `duskOfficeSummer` 줄을 지웠다. 흐림·비·눈인 날은 햇빛 색을 얹지 않는다.
- 밤의 사무실: 야근은 시간을 건너뛰어 사무실이 밤에 나오지 않는다. 밤은 겨울 노을이 끝난 뒤 17:40~18:00뿐이다(`nightOfficeWinter`·`nightOfficeRainWinter`·`nightOfficeSnowWinter`, 모두 W6). 그래서 W6은 겨울 창밖으로 그리고 다른 계절에는 쓰지 않는다.
- 원화 자리([skyArt.ts](../../src/ui/skyArt.ts) `SKY_ART`, 모두 `pending`): W1·W2의 `fallback`은 `dayOffice`, W3~W6은 H7(`dayOfficeWinter`)이고 그것도 없으면 `dayOffice`다. 빛([sceneRedesign.ts](../../src/ui/sceneRedesign.ts) `sceneTint`)은 W5·W6 원화가 오면 저물녘 빛을 빼고, 오기 전에는 지금 빛이다. 겨울 판은 원화가 오면 겨울 푸른 빛을 뺀다. 창 자리는 모두 `OFFICE_GLASS`(지금 사무실과 같다)다. W2·W4는 `RAIN_DRAWN`에 넣어 원화가 오면 비를 덧그리지 않고, 오기 전에는 지금 사무실 창 안에 비를 덧그린다. 창밖이 밤인 시각(W6)에 낮 원화로 물러나는 것은 W6 원화가 오면 풀린다.
- 바뀐 부수 동작: 흐림·비·눈 날 10:40에도 화장실 칸이 나온다(전에는 계절 아침 사무실이 이겼다). 흐린 봄날에는 분홍 빛과 꽃잎, 은행잎 철의 흐림·비 날에는 잎 덧그림이 빠진다(집의 `homeDayCloudy`와 같다).
- 새 판 카드 그림([lifeCardsV3.ts](../../src/data/lifeCardsV3.ts)): 연락·안내로 받은 돈인 `insurance-refund`·`travel-fund-back`은 `MESSAGES`(휴대폰 대화 화면)로 바꿨다. 명세서 그림 카드는 이제 네 장이다. `subscriptions`는 v1·v2와 같은 카드 객체를 쓰므로 `LegacyCardRange`에 `art` 칸을 더해 새 판에서만 `MESSAGES`로 덮는다. [lifeCardArt.ts](../../src/ui/lifeCardArt.ts)는 `LifeCardMoment.newStory`가 참일 때만 이 칸을 보고, App.tsx가 `isNewStoryMarket(game.world.calendar)`를 넘긴다. v1·v2의 그림(고지서)은 그대로다. 휴대폰 알림만 그린 그림은 없어 대화 화면을 빌려 쓴다. 가스비·전기 요금 카드는 건드리지 않았다.
- 시험: [skyScenes.test.ts](../../src/ui/skyScenes.test.ts)의 「날씨별 사무실(W1~W6)」은 봄·여름·가을·겨울 × 맑음·흐림·비·눈 × (가을은 은행잎 철 포함) × 08:00~18:00 5분마다 흐림·비·눈 날에 맑은 창(계절 판·은행잎 판·H7)이 나오지 않는지, 햇빛 색이 없는지, 밤·노을 판을 본다. [scenes.test.ts](../../src/engine/scenes.test.ts)는 가을 17:00이 낮 사무실, 17:55가 저물녘 사무실이다. [lifeCardArt.test.ts](../../src/ui/lifeCardArt.test.ts)는 카드 그림이 판에 따라 바뀌는지, [officeCardArt.test.ts](../../src/ui/officeCardArt.test.ts)는 명세서 카드 네 장을 본다.
- 원화가 오면 할 일 (2026-12-26 마침, 아래 「받는 중이던 원화 24장 연결」)
  1. 원본을 `art-inbox/cards2/`에 두고 `npm run art:v21 -- W1-1 W2-1 W3-1 W4-1 W5-1 W6-1`(온 것만).
  2. `SKY_ART`에서 W 줄의 `pending`을 지운다.
  3. W2·W4에 빗줄기가 실제로 그려졌는지(아니면 `RAIN_DRAWN`에서 뺀다), 창 자리(`OFFICE_GLASS`)가 새 원화와 맞는지 본다. 눈 오는 겨울 낮(W3)은 창 안에만 눈이 내려야 한다.
  4. `sky-capture.mjs`의 겨울 장에 날씨 사무실 칸을 더해 찍어 연다.

### 받는 중이던 원화 24장 연결 (2026-12-26)

위 세 절(하늘·특별 장면 후속, 겨울 방·사무실, 날씨별 사무실)의 「원화가 오면 할 일」을 마쳤다. 메인이 원본과 나란히 비교해 채택했다. 이제 `SKY_ART`에 `pending` 줄이 없고, [skyScenes.test.ts](../../src/ui/skyScenes.test.ts)와 [ui-image-assets.test.mjs](../../tests/ui-image-assets.test.mjs)가 하나라도 남으면 실패한다.

- 채택: V7-1~V11-1, A1-5, A1-6, S1-1, H1-1~H6-1, H7-2, O1-1~O3-1, W1-1, W2-2~W6-2. 변환은 `npm run art:v21 -- V7-1 V8-1 V9-1 V10-1 V11-1 A1-5 A1-6 S1-1 H1-1 H2-1 H3-1 H4-1 H5-1 H6-1 H7-2 O1-1 O2-1 O3-1 W1-1 W2-2 W3-2 W4-2 W5-2 W6-2`(원본은 `art-inbox/cards2/`, 커밋하지 않는다). 첫 판 H7-1·W3-1~W6-1은 산 위 전망탑이 빠졌고, W2-1은 물방울이 만화처럼 크고 처마의 흰 선이 눈처럼 보여 둘째 판을 쓴다. 기록은 [하늘 판](../../docs/art/v2-1/sky-alley-car.md), [겨울 방과 사무실](../../docs/art/v2-1/d9-d12-home-winter-dusk.md), [O1~O3](../../docs/art/v2-1/n1-n3-phone.md).
- 덧그림 자리: 원화를 같은 크기로 겹쳐 보고 정했다. 겨울 차 안 다섯 장은 지금 `CAR_GLASS`와 맞고, V10·V11(비 오는 겨울 낮·밤 차)은 빗줄기가 그려져 `RAIN_DRAWN`에 둔다. 겨울 차의 연말 꼬마전구는 `CAR_EAVE` 처마에만 건다. S1-1(비 안 오는 월급날 책상)은 창 자리를 새로 넣어 눈 오는 월급날에 창 안에만 눈이 내린다. 사무실 여덟 장(`dayOffice`, H7, W1~W6)은 `OFFICE_GLASS` 그대로다. W2·W4는 `RAIN_DRAWN`, 눈 오는 날은 W3 위에, 겨울밤 비·눈은 W6 위에 창 안으로 덧그린다. 집 H1~H6은 원룸·투룸 창 자리가 원본과 같다.
- 빛: W5(겨울 노을)·W6(겨울밤)에는 저물녘 빛을 얹지 않는다. W1~W4에는 원래 빛이 없다. 맑은 겨울 아침 사무실(H7)에는 아침 빛이 그대로 얹힌다(봄·가을과 같은 규칙). `winter: true` 판에는 겨울 푸른 빛을 얹지 않는다.
- 상한가: 맑은 날 노을(`DUSK`)은 A1-5, 겨울 밤은 A1-6이다. [chapter-upper-limit-day-check.mjs](../../tests/chapter-upper-limit-day-check.mjs)의 기대 원화를 바꿨다. 월급날 비 안 오는 밤은 S1-1이다.
- 카드: O1은 월말 표 카드, O2·O3은 명세서 그림 카드 네 장에 쓴다. 연 때·곳으로 고르는 표시 규칙이라 life-v1·v2 판에서도 사무실 낮·집 낮에 연 카드는 새 그림이다. 글·추첨·선택·기록은 그대로다. 겨울 어긋남은 아래 「카드 그림 5장」의 O4·O5로 풀었다.
- 캡처: [sky-capture.mjs](../../docs/screens/game-2.0/street/sky-capture.mjs)에 네 번째 장 [sky-office-390.jpg](../../docs/screens/game-2.0/street/sky-office-390.jpg)(봄 맑음 09:00·13:00, 흐림·비, 겨울 맑음·흐림·비·눈, 겨울 노을 17:00, 겨울밤 17:50, 책상 아래 폰 맑음·흐림·비·겨울)를 더했다. 장 높이는 표 높이에 맞춘다. [chapter-home-scenes-check.mjs](../../tests/chapter-home-scenes-check.mjs)에는 겨울 새벽 원룸·투룸, 07:26에서 07:30을 넘긴 뒤 낮 방, 겨울 노을 투룸, 비 오는 겨울밤, 겨울밤 투룸 판을 더했다. chapter 2의 기본 날짜가 1월이라 맑은 아침 판의 기대 원화는 H5이고, 봄 아침 판을 따로 둔다.
- 용량: 새 그림 24장(장면 21장 PNG 390×844, 카드 3장 WebP 900×400)은 10,454,718바이트(약 9.97MiB)다. 장면 한 장은 0.35~0.59MB(원본 약 2MB)다. 빌드 결과도 같은 만큼 늘었다. 장면 그림은 필요할 때 한 장씩 받고 서비스 워커는 미리 받는 목록 없이 받은 것만 담으므로 첫 실행 때 받는 양은 늘지 않는다. 겨울에 시작하면 첫 장면이 `wakeMorningWinter`(349,141바이트)로 바뀐다.

### 카드 그림 5장: 겨울 명세서·고지서, 집 밤 휴대폰 (2026-12-26)

- 채택: O4-1(겨울 집 낮 명세서), O5-1(겨울 밤 명세서), O6-1(겨울 밤 고지서), N4-1(집 저녁·밤 휴대폰), N4-2(그 겨울 판). 변환은 `npm run art:v21 -- O4-1 O5-1 O6-1 N4-1 N4-2`, 기록은 [N1~N4](../../docs/art/v2-1/n1-n3-phone.md).
- 고르기: [phoneArt.ts](../../src/ui/phoneArt.ts) `phoneSceneAt` 하나로 휴대폰·고지서·명세서의 판을 고른다. 이야기 카드는 `phoneArtAt`, 생활 카드([lifeCardArt.ts](../../src/ui/lifeCardArt.ts))는 같은 `phoneSceneAt`을 부르고 카드마다 그린 그림(own)이 먼저다. 그래서 `lifeCardsV3`의 `MESSAGES`·`lifeBills`와 v1·v2의 `lifeMessages`·`lifeBills` 카드도 연 때에 맞춘다. 글·추첨·기록은 그대로다.
- 휴대폰: 집에서 노을 시작부터 해 뜨기 전까지(자정 뒤 포함), 출근길의 해 뜨기 전은 N4(겨울 N4-2)다. 사무실 저녁과 퇴근길은 지금 그림(`lifeMessages.jpg`)이다. 국화 핀 거실(`messages-home`, C10)은 가을 집 낮에만 그대로 두고 그 밖에는 N1·N4다. 67세 「해원과 오래된 사진을 볼까」는 09:00에 떠서 금요일 장 마감까지 열려 있어 저녁에도 열린다.
- 고지서·명세서: 밤 판은 겨울이면 O6·O5, 겨울 집 낮 명세서는 O4다. 퇴근길·출근길 명세서도 밤 판을 따른다. 대체 글은 [lifeIllustrations.ts](../../src/data/lifeIllustrations.ts) `timedIllustrations`이고, O3의 글을 실제 그림(지폐, 서류 묶음, 봉투, 도장)에 맞췄다.
- 연 때 유지: 이야기 카드는 같은 갈래면 연 때의 그림을 둔다(`phoneArtFamily`에 새 판을 넣었다). 생활 카드는 연 때 한 번 고른다.
- O4는 지금 플레이에서 나오지 않는다. 명세서 카드 네 장이 모두 재직 카드이고, 재직자는 집에 07:00~07:30(겨울은 해 뜨기 전)과 19:00 뒤에만 있다. O3도 봄·여름·가을 07:00~07:30에만 나온다.
- 시험: [phoneArt.test.ts](../../src/ui/phoneArt.test.ts)에 장소 네 곳 × 시각 다섯(해 뜨기 전·낮·노을·밤·자정 뒤) × 계절 넷의 기대 그림 표, 월말 표, 생활 카드와 이야기 카드가 같은 판인지, C10 규칙, 경계 시각. [lifeCardArt.test.ts](../../src/ui/lifeCardArt.test.ts), [officeCardArt.test.ts](../../src/ui/officeCardArt.test.ts)를 새 판에 맞췄다.
- 브라우저: [life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)에 겨울 저녁 집 휴대폰·고지서·명세서(29세)와 봄 저녁 집 휴대폰(35세, 29세 봄에는 휴대폰 카드가 뜨지 않는다)을 더했다. [chapter-romance-art-check.mjs](../../tests/chapter-romance-art-check.mjs)에 67세 저녁(N4)과 노을 직전에 열어 노을 시작을 넘겨도 같은 그림인지(`holdPast`)를 더했다. 이 검사의 67세 계좌는 실제 나이 전환처럼 은퇴로 표시한다(전에는 낮에 사무실로 잡혔다).
- 캡처: [phone-night-390.jpg](../../docs/screens/game-2.0/story-art/phone-night-390.jpg)(위: 겨울 저녁 휴대폰·고지서·명세서, 봄 저녁 휴대폰, 67세 저녁. 아래: 연 곳·시각별 카드 표), [phone-night-320.jpg](../../docs/screens/game-2.0/story-art/phone-night-320.jpg). [sky-capture.mjs](../../docs/screens/game-2.0/street/sky-capture.mjs) 카드 표에 휴대폰 줄과 「겨울 집 10:00·21:00」 칸을 더해 [sky-winter-390.jpg](../../docs/screens/game-2.0/street/sky-winter-390.jpg)를 다시 찍었다. O4는 이 표로 본다.

### 창밖이 앞뒤 장면과 이어지게: 날씨 판 21장과 카드 규칙 (2026-12-26)

독립 검수에서 편의점이 늘 비 오는 밤, 전철이 늘 새벽, 눈이 안 보인다는 결함이 나왔다. 그림은 판(life-v1~v3)과 상관없이 연 때와 곳으로 고르고 글·추첨·기록·시세 지문은 그대로다.

- 채택: T1-1, T2-2, T3-1, T4-2, T5-2, T6-2, P1-1~P6-1, M1-1~M3-1, J1-1, B1-1, R1-1, R2-1, K1-1, K2-1(원본 `art-inbox/cards2/`, 커밋하지 않는다). T2-1·T4-1·T5-1·T6-1은 창밖 집 모양이 달라 쓰지 않는다. 변환은 `npm run art:v21 -- T1-1 T2-2 T3-1 T4-2 T5-2 T6-2 P1-1 P2-1 P3-1 P4-1 P5-1 P6-1 M1-1 M2-1 M3-1 J1-1 B1-1 R1-1 R2-1 K1-1 K2-1`, 기록은 [하늘 판](../../docs/art/v2-1/sky-alley-car.md)과 [D9~D12](../../docs/art/v2-1/d9-d12-home-winter-dusk.md)의 「겨울 비 오는 아침 방」.
- 카드 [1]: [phoneArt.ts](../../src/ui/phoneArt.ts) `phoneSceneAt(scene, place, minute, season)`. 사무실이면 시각과 상관없이 고지서·월말 표 O1, 명세서 O2, 휴대폰은 해 뜬 뒤~17:30 N2·그 밖 지금 그림. 사무실이 아니면(집·출근길·퇴근길) 해 뜬 뒤~노을 전은 낮빛 판(고지서 N3-4/겨울 N3-5, 명세서 O3/겨울 O4, 휴대폰 N1/겨울 N1-3), 그 밖은 밤 판(겨울 O6·O5·N4-2). `BILLS_MORNING_TO`(11:00)는 없앴다. 겨울 출근길 07:30~08:00에 O4가 나온다. 퇴근길 휴대폰도 집과 같은 N1·N4다. O1의 대체 글은 「사무실 책상 위에 놓인 표 두 장과 연필, 계산기」로 고지서 카드에도 맞췄다. 장소는 [earlyRetirement.ts](../../src/ui/earlyRetirement.ts) `scenePlace`(장면과 같은 판정)라 희망퇴직으로 나가는 날은 장면·카드 모두 사무실이다.
- 편의점 [2]: [scenes.ts](../../src/data/scenes.ts) `STORE_COUNTER`·`STORE_MINUTES`(18:35~18:50)와 [engine/scenes.ts](../../src/engine/scenes.ts) `storeCounterScene`. 하늘은 `skyAt`이고 앞뒤 골목(`pickStreetScene`)과 같다. 맑은 여름 18:35~18:40만 골목이 낮인데 노을(T2-2)로 당긴다. 흐린 날은 노을이 없어 노을 끝까지 T3, 그 뒤 T1이다. 비 오는 날은 노을 끝까지 T4, 그 뒤 원본. 겨울은 해가 진 뒤라 T5·T6. 67세 가게 알바([ShiftScene.tsx](../../src/ui/ShiftScene.tsx))도 같은 함수를 쓰고, 18:35보다 이른 맑은 낮은 T3, 22:00은 밤 판이다. `paintShift` 덧그림 좌표는 새 판과 같은 계산대·유리문 자리다.
- 출근길: 전철은 봄·가을 맑음 원본(새벽노을), 여름 맑음 P1, 봄·여름·가을 흐림 P2·비 P3, 겨울 맑음 P4·흐림과 눈 P5·비 P6. 파일이 빠지면 겨울은 원본·P2·P3으로 물러난다. 차 안은 봄·가을 맑음만 원본 `morningSubwayCar`, 나머지는 낮 차 안 판(`carDay`·`carDayCloudy`·`carDayRain`·`carDayWinter`·`carDayCloudyWinter`·`carDayRainWinter`). 겨울 07:30은 해가 뜬 뒤라 낮 판과 맞다. 손잡이 장면(`subwayGrip`)의 차 안도 날씨·계절 판이다. 걸어서 손잡이 장면은 원화가 하나라 그대로다.
- 특별 장면 [3]: `specialBigLoss`·`specialJackpot`·`specialMarginCall`·`specialBankrupt` 줄에 `sky: NIGHT`. 낮·노을에는 그 시각의 평소 방이고 `markMoment`가 불리지 않아 본 것으로 세지 않는다(월급날과 같다). 결산 카드(20:00)의 사진 자리(`momentShots`, `card`·`cardCap`)는 그대로다. 겨울은 J1·B1·M2·M3, 봄·여름·가을 비 안 오는 반대매매는 M1이다. 다시 산 아침은 겨울 R1, 봄·여름·가을 흐림 R2. 겨울 비 아침 방은 K1·K2.
- 덧그림: [sceneRedesign.ts](../../src/ui/sceneRedesign.ts) `STORE_GLASS`·`SUBWAY_GLASS`·`MARGIN_GLASS`를 원본 창 모양대로 넣고 `weatherArea(scene, asset)`로 창 영역을 고른다. 빗줄기가 그려진 T4·T6·P3·P6·M3과 원본 편의점은 `RAIN_DRAWN`.
- 눈 [4]: `drawWeather` 눈송이 64→120, 2칸 송이 셋 중 하나→둘 중 하나. 집 밤 창에서 8송이쯤이던 눈이 15송이쯤 보인다. 골목은 가벼운 눈, 사무실 창은 좁아 여전히 옅다. 150부터 송이 자리 격자가 줄무늬로 보일 위험이 있어 120으로 멈췄다. 덧그림은 캔버스 안이라 HUD 글자·버튼 뒤에 깔린다.
- 시험: [weatherArt.test.ts](../../src/ui/weatherArt.test.ts)(편의점 표·골목 하늘 일치·가게 알바·전철·차·손잡이·특별 장면·결산 사진·겨울 비 아침·덧그림 창). [homeDay.test.ts](../../src/ui/homeDay.test.ts)의 겨울 눈 14:00 반대매매, [recoveryMoments.test.ts](../../src/ui/recoveryMoments.test.ts)의 여름 19:30 파산은 이제 평소 방이 기대값이다. 브라우저 [chapter-home-scenes-check.mjs](../../tests/chapter-home-scenes-check.mjs)에 겨울 비 아침 원룸·투룸(K1·K2) 두 경우를 더했다(첫 비 오는 날을 찾는 검사라 계절을 지정하지 않은 비 아침은 3월이고 D3 그대로다), [chapter-recovery-play.mjs](../../tests/chapter-recovery-play.mjs)는 가게 알바 그림 이름이 `storeCounter…` 판 전체를 받는다. [chapter-upper-limit-day-check.mjs](../../tests/chapter-upper-limit-day-check.mjs)의 겨울 집 밤은 J1(`specialJackpotWinter`), [chapter-recovery-scenes-check.mjs](../../tests/chapter-recovery-scenes-check.mjs)의 1월 파산한 밤·다시 산 아침은 B1·R1(`specialBankruptWinter`·`specialRebuyWinter`)이 기대값이다.
- 캡처: [sky-capture.mjs](../../docs/screens/game-2.0/street/sky-capture.mjs)가 [편의점](../../docs/screens/game-2.0/street/sky-weather-store-390.jpg)·[출근길](../../docs/screens/game-2.0/street/sky-weather-morning-390.jpg)·[집 특별 장면과 비 오는 겨울 아침](../../docs/screens/game-2.0/street/sky-weather-home-390.jpg)의 날씨·계절 표, [눈 390](../../docs/screens/game-2.0/street/sky-snow-390.jpg)·[320](../../docs/screens/game-2.0/street/sky-snow-320.jpg)(맑은 날과 눈 오는 날 집·골목·사무실)을 찍는다. 카드 표에 겨울 출근길 07:40, 집 14:00, 여름·겨울 퇴근길 18:20 칸을 더했다.
- 알갱이: 제품 크기로 줄이면 원본 `storeCounter`는 계산대 모서리 계단이 2~3칸 더 굵고, 새 판은 2.1 골목(L3)과 같은 고른 알갱이다. 반 크기로 줄였다 키우는 방법은 차이가 작아 쓰지 않았다.
- 남은 것: 연말에 비 오는 겨울날 물렸을 때도 연말 골목 대신 편의점이 나온다(기존 규칙). 빨리 감기로 지나간 특별 장면은 사진으로 남지 않는다(기존 동작). 휴대폰 대체 글 「아침빛…」이 14:00·18:20에도 나온다(낮빛 판의 기존 글). 여름 비 판(`…RainSummer` 이름)에는 기존처럼 푸른 빛이 덧입혀진다.

### 55·67세 생활 카드 그림 28장 (2026-12-26)

- 채택: 메인이 기존 카드와 나란히 놓고 카드 글과 대조해 28장 모두 채택했다. 원본은 `art-inbox/cards2/final28/<카드 id>.png`(커밋하지 않음), 같은 `cards2/`의 번호 없는 예전 판은 쓰지 않았다.
- 가져오기: 기존 70장과 같은 [`import-life-cards.mjs`](../../scripts/art/import-life-cards.mjs)(900×400 cover, lanczos3, WebP 품질 90)로 `src/assets/events/cards/<카드 id>.webp` 28장을 넣었다. 도구에 `--from <폴더>`(cards2 아래 하위 폴더)와 `--titles <대본.md>`(데이터에 아직 없는 카드의 제목을 대본 목록 표에서 읽음)를 더했다. 다시 돌리는 명령: `CAPTURE=docs/screens/game-2.0/life-cards/cards-late28-390.jpg node scripts/art/import-life-cards.mjs --from final28 --titles <stuck-again-v2-1 폴더>/docs/game-2.0/revamp/stories/11-late-life-cards.md`.
- 기록: [life-cards.md](../../docs/art/v2-1/life-cards.md) 98줄 표, [provenance.json](../../tests/fixtures/art/provenance.json) 28항목(capture는 확인 시트), [설명서 28장 절](../../docs/game-2.0/revamp/6-art-briefs.md#5567세-생활-카드-28장-2026-12-26)(대본의 제목·그림 설명).
- 확인: 기존 카드 2장(`two-servings`·`auto-taxi`)과 28장을 390 폭 카드 그림 크기(338×150 CSS px, 화면 배율 2)로 크롬에 나란히 놓은 [확인 시트](../../docs/screens/game-2.0/life-cards/cards-late28-390.jpg)를 직접 열어 봤다. 줄인 뒤에도 선과 글자 없는 화면·종이 모양이 기존 카드와 같은 정도로 또렷하다.
- 카드 데이터(`src/data/lifeCardsV3.ts`)는 이 가지에서 만들지 않았다(다른 가지에서 28장을 넣는 중). 그래서 [lifeCardArt.test.ts](../../src/ui/lifeCardArt.test.ts)의 「카드 그림 파일 이름은 모두 새 판 카드 이름이고, 그 카드에는 그림 설명(draw)이 있다」가 `alumni-talk.webp`부터 실패한다. 그림에 짝이 되는 카드가 아직 없어서이고 시험은 고치지 않았다. 두 가지를 합친 뒤 통과를 확인한다.

### 판 설명 글과 사흘 검사의 순서 의존 (2026-12-26)

- 설명 글: 휴대폰·고지서·명세서의 낮 판은 해 뜬 뒤부터 노을 전까지, 날씨와 상관없이 나온다(`phoneSceneAt`은 날씨를 보지 않는다). 그래서 [`timedIllustrations`](../../src/data/lifeIllustrations.ts)의 낮 판은 「아침빛·햇빛·아침」 대신 「낮빛」으로, 밤 판은 노을 무렵과 해 뜨기 전에도 나오므로 「밤·저녁」 대신 그림에 보이는 「(창밖에) 불 켜진 집들」로 바꿨다. 사무실 판(N2·O1·O2)은 시각·날씨 말이 없어 그대로다. 이야기 카드는 같은 판을 쓰지만 그림 설명 글이 비어 있어(`BlindDateCard`의 `alt=""`) 고칠 글이 없다. [`phoneArt.test.ts`](../../src/ui/phoneArt.test.ts)에 판 설명 글에 아침·저녁·밤·햇빛·날씨 말이 없는지 보는 시험을 더했다.
- 사흘 검사: [`three-days-play.mjs`](../../tests/three-days-play.mjs)는 한 Chrome으로 경로를 이어 돌리는데, 경로를 바꿀 때 IndexedDB의 판만 새로 심고 localStorage는 그대로였다. `credit`·`retired`가 주식창을 열면 「휴대폰을 열어 둔 채 나감」(`phoneMode.ts`의 `loadOpen`, 사용자 결정 2026-11-14)이 기억돼, 다음 `outfit` 판이 주식창이 열린 채 시작했다. 휴대폰이 열려 있으면 이야기 카드는 창 대신 휴대폰 머리의 「생활 · 빈 계좌의 아침」 알림(누를 수 없는 상태 표시)으로 오고 주식창을 닫으면 창으로 뜬다. 검사는 주식창을 닫지 않으니 카드를 끝내 찾지 못했다. 단독 `outfit`은 새 브라우저라 통과했다. 이제 경로마다 `fresh()`가 그 주소의 저장 전부(`Storage.clearDataForOrigin`)와 sessionStorage, 검수 시계를 지우고 시작한다. 대기 시간과 확인은 그대로다.
- 게임 결함이 아닌 근거: 주식창을 열어 둔 판(localStorage에 열림 기억)에서 35세 파산 다음 날을 열면 07:34에 주식창 머리에 「생활 빈 계좌의 아침」 알림이 보이고, 「주식 닫기」를 누르면 같은 시각에 카드가 창으로 뜬다(일회용 검사, 캡처는 작업 폴더 밖에 두었다). 카드는 그날 밤까지 열려 있다.

## 검수 상태

- 그림을 넣기 전 `npm run test:assets` 11개 통과(2026-12-25).
- A1(2026-12-25): `npx vitest run src/ui/sceneRedesign.test.ts` 등 관련 검사, `npx tsc --noEmit`, `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-upper-limit-day-check.mjs` 17장 통과. 독립 검수는 전이다.
- C1·C6(2026-12-25): `npx tsc --noEmit`, `npx vitest run`, `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-romance-art-check.mjs` 12장 통과. 카드의 얼굴·머리끝·찻잔이 잘리지 않음을 캡처로 확인했다. 독립 검수는 전이다.
- C6 후속(2026-12-25): `npx tsc --noEmit`, `npx vitest run` 101파일 1,069개, `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-romance-art-check.mjs` 18장 통과. 이야기 문구 파일의 변경은 그림 키 세 줄뿐이라 life-v1·v2 판의 카드 추첨·글·기록은 그대로다. 390·320 캡처를 열어 청첩장 전체, 공원 작은 그림, 해원의 얼굴과 자막 위치를 확인했다. 독립 검수는 전이다.
- D1·D2(2026-12-25): `npx tsc --noEmit`, `npx vitest run`(전체 103파일 중 그림 목록 시험 1개가 원화 전용 장면에서 실패해 시험을 「도트 판 또는 원화」로 넓힌 뒤 해당 파일 재실행 통과), `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-recovery-scenes-check.mjs` 12장 통과. 파산한 밤·같은 밤 새로고침·다음 날 밤·투룸 파산 밤·다시 산 다음 아침·그 아침 새로고침·그다음 아침을 390·320 캡처로 열어 확인했다. 독립 검수는 전이다.
- D3·D4(2026-12-25): `npx tsc --noEmit`, `npx vitest run` 104파일 중 1,088개 통과·5개 시간 초과(다른 검사와 함께 돌아 부하 평균 40 안팎. 시간 제한은 그대로 두고 그 3파일 `chapterMarket`·`romanceStory`·`chapterLifePlay`만 다시 돌려 52개 통과), `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-home-scenes-check.mjs` 12장 통과. 바꾸기 전 빌드에서 같은 판을 `HOME_SCENES_RECORD=1`로 찍어 비 오는 아침 셋이 맑은 방이던 것을 전후로 나란히 놓고 열어 확인했다. 독립 검수는 전이다.
- D5~D8(2026-12-25): `npx tsc --noEmit`, `npx vitest run` 105파일 중 1,090개 통과·6개 시간 초과(다른 검사와 함께 돌아 부하 평균 20~30. 시간 제한은 그대로 두고 그 5파일 `chapterMarket`·`chapterLifePlay`·`chapterPlay`·`dailyPlay`·`skipToday`만 다시 돌려 66개 통과), `npm run test:assets` 11개, `npm run build:chapters`, `node tests/chapter-home-scenes-check.mjs` 30장 통과(67세 평일 10시·14시·17:20·19시, 14시 비·눈, 투룸 14시, 겨울 14시·17:40과 비 오는 아침 판). 바꾸기 전 빌드에서 같은 판을 `HOME_SCENES_RECORD=1`로 찍어 낮이 모두 밤 방이던 것을 전후로 나란히 놓고, 시계·알림 알약·메뉴·계기판 글자를 390·320에서 열어 확인했다. 독립 검수는 전이다.
- 이야기 E·G·H·I·K(2026-12-25): `npx tsc --noEmit`, `npx vitest run` 118파일 1,399개 통과(시간 초과 없음), `npm run test:assets` 11개, `npm run build:chapters`, 390에서 돌아온 사람 break·hold·cafe·left, 희망퇴직 exit·stay, 통장 sell·decline·drawer, 인증방 다섯 경로, 점심 내기 join·pass·cut 통과. 320은 돌아온 사람 left, 희망퇴직 exit, 통장 sell, 인증방 scam-stay, 점심 내기 join. `node tests/weekend-race-play.mjs`도 다시 통과. 새로 붙인 카드는 390 전부와 320 대표 캡처를 열어 시각·장소·날씨·인물을 확인했다. 독립 검수는 전이다.
- 검수 지적 후속(2026-12-25): `npx tsc --noEmit`, `npx vitest run` 123파일 1,512개, `npm run test:assets` 11개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. 브라우저는 `weekend-race-play`(390·320, 결승선 머리글·탭 숨김·장소 창 끝까지 내리기와 Tab 순환), `chapter-romance-art-check` 30장, `chapter-home-scenes-check` 30장, `chapter-recovery-scenes-check` 12장, `chapter-market-news-watercolors-check`(320·390), `returned-story-play`·`limited-draw-play` 390·320 통과. 같은 포트를 준 크롬 두 개를 동시에 띄워 서로 다른 탭에 붙는 것도 확인했다. 독립 검수 재확인은 전이다.
- 급한 원화 24장(2026-12-25): `npm run art:v21` 전체 다시 변환, `npm run test:assets` 11개, `npx tsc --noEmit`, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. `npx vitest run`은 125파일 1,539개 중 5개 실패(부하 평균 20~25에서 시간 초과 4개, 같은 파일의 옷 구매 저장 실패 시험 1개). 시간 제한은 그대로 두고 그 3파일 `lifeCardsV3`·`chapterLifePlay`·`chapterPlay`만 다시 돌려 52개 통과. 브라우저는 `chapter-home-scenes-check`(1차는 경계 앞 경우가 이어하기 동안 흐른 6분 때문에 노을로 넘어가 실패. 경계 앞 경우를 15분 앞에서 시작하게 고쳐 다시 돌려 통과), `weekend-race-play` 390·320(1차는 검사 안 `RACE_ART` 선언 순서 오류로 실패, 고쳐 통과), `chapter-romance-art-check` april·april-occasional·closing-visit·reunion-old-offer·question-april(1차는 앞 판 기록이 두 판에 겹쳐 저장 형식 오류, 고쳐 통과), 390에서 돌아온 사람 네 경로·인증방 전 경로·통장 drawer·점심 내기·한정판·희망퇴직, 320에서 돌아온 사람 break·cafe·인증방 scam-dip·plain-stay·통장 drawer·점심 내기 join·한정판 win·희망퇴직 exit·morning, 사흘 dawn 390·320(「빈 계좌의 아침」 N3 확인을 더함) 통과. 모아 보기 [겨울 노을 집](../../docs/screens/game-2.0/home-day/winter-dusk-390.jpg)·[아침 골목](../../docs/screens/game-2.0/street/morning-alley-390.jpg)·[겨울 경마](../../docs/screens/game-2.0/weekend-race/winter-390.jpg)·[두 번째 묶음](../../docs/screens/game-2.0/story-art/second-390.jpg)·[휴대폰](../../docs/screens/game-2.0/story-art/phone-390.jpg)과 각 320판을 열어 확인했다. 독립 검수는 전이다.
- A1 생활 카드·노을 방(2026-12-26): `npm run build:chapters`, `LIFE_WIDTH=390·320 node tests/life-cards-v3-check.mjs` 통과, `node tests/chapter-home-scenes-check.mjs` 48장 통과, `npx tsc --noEmit`, `npm run test:assets`.
- 하늘 판(2026-12-26): `npx tsc --noEmit`, `npx vitest run` 126파일 1,549개, `npm run test:assets` 12개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. 브라우저 검사는 `chapter-home-scenes-check` 48장과 겨울 흐림·비·눈 낮 방 6장(D13·D14), `chapter-upper-limit-day-check` 21장, `three-days-play dawn`이 통과했다. `asset-quality-play`는 첫 단계인 방산 수출 기사 찾기(21일)에서 멈춘다. 이 단계는 장면과 상관없다. [sky-390.jpg](../../docs/screens/game-2.0/street/sky-390.jpg)는 열어서 확인했다. 독립 검수는 아직 하지 않았다.
- 하늘·특별 장면 후속(2026-12-26): `npx tsc --noEmit`, `npx vitest run` 126파일 1,560개, `npm run test:assets` 12개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. 브라우저는 `chapter-home-scenes-check` 52장, `chapter-upper-limit-day-check` 29장(노을·여름 낮·흐림·밤·겨울·비·겨울 비·차 노을·겨울 차, 390·320, 집과 늦게 연 판), `asset-quality-play`(2026-02-09 탱크 기사 716×320, 2026-03-18 비 오는 아침 창 104칸·창 밖 0칸, 2026-02-11 비 오는 겨울밤 차 덧그림 0칸, 2026-02-20 눈 오는 밤 차 263칸·창 밖 0칸, 맑은 겨울밤 차 V5) 통과. `sky-capture.mjs`로 [sky-390.jpg](../../docs/screens/game-2.0/street/sky-390.jpg)와 [sky-special-390.jpg](../../docs/screens/game-2.0/street/sky-special-390.jpg)를 다시 찍어 열어 보았다. 꼬마전구는 차양 앞단·겨울밤 차 창밖 처마를 따라 작게 켜지고, 흐린 겨울 낮(L4)의 눈은 그늘 칸 덕에 하늘에서도 보인다. 독립 검수는 전이다.
- 날씨별 사무실·새 판 카드 그림(2026-12-26): `npx tsc --noEmit`, `npx vitest run` 127파일 1,568개 한 번에 통과, `npm run test:assets` 12개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. 원화가 오기 전이라 브라우저 캡처는 찍지 않았다. 독립 검수는 전이다.
- 받는 중이던 원화 24장 연결(2026-12-26): `npx tsc --noEmit`, `npm run test:assets` 12개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. `npx vitest run`은 127파일 1,568개 중 2개 실패했다. 하나는 이번 기록에 V7~S1 원본 해시가 빠진 것이라 [하늘 판 기록](../../docs/art/v2-1/sky-alley-car.md) 표에 넣었다. 다른 하나는 바꾸지 않은 `socialServer.test.ts`의 계정 전환 시험이다(다른 검사와 함께 돌아 부하가 높았다). 두 파일만 다시 돌려 32개 모두 통과했다. 브라우저는 `chapter-home-scenes-check` 64장, `chapter-upper-limit-day-check` 31장, `asset-quality-play`를 통과했다. `asset-quality-play`에서는 비 오는 겨울밤 차의 기대 원화를 V11(`carNightRainWinter`)로 바꿨고 덧그림은 0칸이다. `sky-capture.mjs` 네 장(sky·sky-special·sky-winter·sky-office)과 각 검사의 390·320 묶음을 열어 보았다. 겨울 방은 새벽→낮→노을→밤 창밖 가지가 원룸·투룸 모두 이어진다. 비 오는 겨울밤 방과 눈 오는 사무실은 창 안에만 날씨가 그려진다. 사무실 여덟 장에서 전망탑이 보이고, W1~W4·W5·W6에 덧입힌 햇빛이 없다. 독립 검수는 전이다.
- 카드 그림 5장(2026-12-26): `npx tsc --noEmit`, `npx vitest run` 127파일 1,570개 한 번에 통과, `npm run test:assets` 12개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. 브라우저는 `life-cards-v3-check` 390 6경우·320 2경우(겨울 저녁 집 휴대폰·고지서·명세서, 봄 저녁 집 휴대폰), `chapter-romance-art-check` 전체 42장(67세 낮 C10·저녁 N4, 노을 직전에 열어 17:52를 넘겨도 같은 그림) 통과. 캡처는 직접 열어 봤다. 독립 검수는 전이다.
- 날씨 판 21장·카드 규칙(2026-12-26): `npx tsc --noEmit`, `npx vitest run` 128파일 1,582개 한 번에 통과, `npm run test:assets` 12개, 시세 지문 `check`(life-v1·v2·v3 같음), `npm run build:chapters` 통과. 브라우저는 `chapter-home-scenes-check` 68장, `chapter-upper-limit-day-check` 31장, `chapter-recovery-scenes-check` 12장, `chapter-recovery-play`(67세 가게 알바 1월 20:12는 T5-2), `life-cards-v3-check` 390·320, `early-retirement-play` exit·stay·morning 통과. `three-days-play`는 전체를 이어 돌리면 `retired`·`repaid` 다음 `outfit`에서 「빈 계좌의 아침」 카드가 주식 창 뒤에 대기해 시간이 넘는다. 바꾸기 전 커밋(9e9fc15b) 빌드에서도 같은 순서로 똑같이 실패하므로 이번 변경과 무관하다. 앞 6경로(call·dawn·dawn-spring·credit·retired·repaid)는 전체 실행에서, 옷 경로 넷(outfit·outfit-smile·outfit-missed·outfit-broke)은 따로 돌려 모두 통과했다. 390·320 캡처는 직접 열어 봤다. 독립 검수는 전이다.
- 55·67세 생활 카드 그림 28장(2026-12-26): `npm run test:assets` 12개 통과. `npx vitest run` 128파일 1,582개 중 1개 실패(`lifeCardArt.test.ts`의 그림·카드 짝 시험, 카드 데이터가 다른 가지에 있어서다. 합친 뒤 확인). 확인 시트를 직접 열어 봤다. 독립 검수는 전이다.
- 판 설명 글·사흘 순서 의존(2026-12-26): `npx tsc --noEmit`, 관련 vitest 17파일 243개 중 1개 실패(위의 그림·카드 짝 시험, 그대로), `npm run test:assets` 12개, `npm run build:chapters` 통과. `node tests/three-days-play.mjs` 10경로를 한 번에 이어 돌려 모두 통과(390), `STORY_WIDTH=320 node tests/three-days-play.mjs call credit retired outfit` 통과. 두 폭의 `outfit-three-days-start-35` 캡처에서 「빈 계좌의 아침」이 창으로 뜬 것을 직접 열어 봤다. 시간 초과는 없었다.
