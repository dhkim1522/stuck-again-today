# 디자이너 인수인계

폴더 `stuck-again-today`, 브랜치 `design`. 공통 규칙은 [TEAM.md](../TEAM.md). 그림을 그릴 때는 [docs/pixel/ART_RULES.md](../docs/pixel/ART_RULES.md)도, 폰 화면을 만들 때는 [docs/pixel/UI_RULES.md](../docs/pixel/UI_RULES.md)도 읽는다. `src/data/`의 글을 고치면 올리기 전에 `npx vitest run src/data/content.test.ts`.

## 받은 부탁

- (기획자, 2026-11-14) 게임 속 글을 쓰기 전에 [CONTENT_RULES.md](../CONTENT_RULES.md)를 읽는다. 생활 카드·오늘의 한 줄에 숨은 이름을 넣으면(4장 표의 규칙대로) 기획자 "받은 부탁"에 표에 더해 달라고 적는다. 아직 넣지 않았다.

- (기획자, 2026-11-14, 사용자 확정) 기획서 v0.4와 버전별 계획 [ROADMAP.md](../ROADMAP.md). **지금은 V1 일만 한다.** 디자이너의 V1 일: 폰 모드 시안(아래 1) → 처음 30초 안내 화면(기획자가 글을 주면). 아래 2와 특별 장면·계절 덧입히기는 **V2라서 아직 시작하지 않는다**(기록용).
  1. ~~**폰 모드 (V1)**~~ 시안 끝(2026-11-14, 아래 "다음에 할 일" 맨 위). 개발자에게 넘김.
  2. **자산 단계와 첫 갈림길 (V2, 아직 시작하지 않음)** (기획서 6장): 자산 단계를 넘었을 때 뜨는 갈림길 카드("투룸으로 이사할까?" [이사한다] [아직])와 **이사한 투룸 집 장면**(밤의 집 책상·아침 기상과 가구·옷이 말이 되게). 내 정보 탭에 지금 단계가 보이는 자리.
- 매수·매도 버튼 자리(왼쪽 매도, 오른쪽 매수)는 사용자가 지금대로 두기로 했다.

## 확정된 것

- **자는 장면은 그리지 않는다. 3인칭과 1인칭 컷을 섞는다. 같은 방은 장면이 바뀌어도 가구와 옷차림이 말이 돼야 한다** (사용자 결정, 2026-11-13 늦은 밤). 침대를 방 앞쪽에 그려 넣은 "불 꺼진 방"(3인칭)은 "없던 곳에 침대가 생긴다"는 지적으로 버렸고, 아침에 같은 책상에서 기지개 켜는 판도 "같은 자리에서 일어나는 건 말이 안 된다"는 지적으로 버렸다. 자세한 것은 기획서 7장과 ART_RULES.md "구도".
- **구도는 과감하게** (사용자 결정, 2026-11-13 늦은 밤): 중요한 것 하나를 크게, 덜 중요한 것은 가리거나 뺀다. 화장실 칸을 이 지적으로 다시 그렸다. ART_RULES.md "구도".
- **장면은 "풍부한 도트"**. 기준 그림: 낮 골목(`dayAlley`), 비 오는 밤(`nightRain`), 밤의 집 책상(`homeNight`). 회사 책상(`dayOffice`)과 지하철(`morningSubway`)은 사용자가 고른 판이라 더 다듬지 않는다.
- **이벤트 그림은 수채화**. 도트 화면 위에 수채화가 뜨면 그림체 차이만으로 "특별한 일"이 전해진다. 기준 그림은 `docs/watercolor/scene-event-window.js` 한 장(열애설).
- **계좌 상태는 그림체가 아니라 내용으로**: 주인공의 반응, 소품, 무심한 세상, 자조적인 글. 본보기 `nightRain` / `nightRainBad`.
- **장면은 조건이 붙은 목록으로 두고 계속 늘린다**(장소, 시간대, 계절, 날씨, 계좌 상태, 특별한 날). 첫 버전은 기본 장면만으로 완성. 덧입히기와 새 구도를 나눈다. 주인공 크기는 장면마다 다르다.
- **종목 화면**: 차트는 선 하나(캔들 없음), 기간 1일·1주·1달·3달. 내 보유(수량·평균, 평가 금액, 평가 손익). 아래에 그 종목의 최근 소식 한 줄(없으면 숨김). 차트 위 이벤트 표시는 없음. 수수료와 세금 없음.
- **20시 결산**: "오늘의 한 줄"은 게임이 써 준다. 화면은 지금 그대로(주인공 큰 얼굴은 만들지 않음).
- 기획서의 단순함 원칙(1장), 종목 100개(4장)는 다른 세션에서 정해졌다.

## 시안 (모두 claude.ai 비공개 아티팩트)

| 무엇 | 주소 | 틀 / 장면 |
|---|---|---|
| 낮 골목 | https://claude.ai/artifact/Q81HtCxxknCUiqHfToD5EJ | `mock-day` / `dayAlley` |
| 비 오는 밤 | https://claude.ai/artifact/8ghQNAQDmMCg46VtuUvm31 | `mock-rain` / `nightRain` |
| 맑은 저녁 (퇴근길 기본, 반응을 기다림) | https://claude.ai/artifact/8pswckfp81YMVZ4YAoKdzV | `mock-clear` / `nightClear` |
| 평범한 날·물린 날 | https://claude.ai/artifact/JzF3CgXKdZkrZsjkLHvrwc | `mood.src.html` |
| 회사 책상 | https://claude.ai/artifact/AwgKvkWNWdi7cRvNTeSuxS | `mock-office` / `dayOffice` |
| 회사 창가의 세 시간대 (아침·한낮·노을, 기준 그림과 나란히. 반응을 기다림) | https://claude.ai/artifact/A9GwbLvzU4nmtgmT3q4di3 | 캡처를 모은 쪽(`render.cjs`로 뽑은 그림). 틀은 `mock-office-morning` / `morningOffice`, `mock-office-dusk` / `duskOffice` |
| 지하철 | https://claude.ai/artifact/SFMg6SKZMm9Zt3k9sTR8dP | `mock-subway` / `morningSubway` |
| 밤의 집 책상 | https://claude.ai/artifact/YZqZsHRhdzLU2UsoT6fzLN | `mock` / `homeNight` |
| 아침 기상 (1인칭, 사용자 확정) | https://claude.ai/artifact/ExC5de1uCUTGFL86VLA6NU | `mock-wake` / `wakeMorning` |
| 회사 화장실 칸 (1인칭, 구도를 다시 잡은 판) | https://claude.ai/artifact/EXtBNGvEnyr9cDqAPndk4V | `mock-stall` / `officeStall` |
| 하루 흐름 (시계가 흐르며 장면이 바뀜) | https://claude.ai/artifact/CbHP7qRQV5Mman83bWVTrV | `day.src.html` |
| 수채화 이벤트 그림 열다섯 장 (이벤트 108가지 모두) | https://claude.ai/artifact/91vJJ21XAh4NAx7Pv6odpG | `docs/watercolor/gallery.src.html` → `node docs/watercolor/build.cjs` → `out/gallery.page.html` |
| 이벤트 세 가지를 도트와 수채화로 나란히 (사용자가 도트판도 보고 나서 **수채화로 확정**, 2026-11-14) | https://claude.ai/artifact/KrTZx527Gqr1d9cyGhSWRb | `docs/watercolor/compare.src.html` → `out/compare.page.html`. 도트판은 `eventOilDusk`(`scene-event-oil-dusk.js`), `eventDrug`(`scene-event-drug.js`) |
| 이벤트 도트·수채화 비교 | https://claude.ai/artifact/G8Vxdj7KLwBfVSNKVHmxCH | `event-style.src.html` |
| 종목 목록과 **폰 모드** (증권 탭 첫 화면, 아래 "폰 모드" 버튼 또는 시트 오른쪽 위 `크게`) | https://claude.ai/artifact/EpdygjqvXEUeUmjcXipCvc | `list.src.html` (주소 끝 `#full`, `#full-all`) |
| 종목 목록 (폰 모드가 생기기 전 판, 기록용) | https://claude.ai/artifact/8gLgpGnWqAskMajxtrVPsG | `list.src.html`의 옛 판 |
| 종목 상세와 주문, 상태 다섯 가지 | https://claude.ai/artifact/VvTfqQsT5QXqGq3kBKqU55 | `stock.src.html` |
| 이벤트 모달 등장 연출 | https://claude.ai/artifact/2kmFpum8A2RMv7Ysis87MG | `event-in.src.html` |
| 생활 이벤트 카드 (19장 넘겨 보기) | https://claude.ai/artifact/KzzFzdLzpSj5yKCJ9v6wg5 | `life.src.html` |
| 문구 모음 (오늘의 한 줄, 생활 카드) | https://claude.ai/artifact/8TM1Bz6mfmmJuruW5nRebX | `lines.src.html` |
| 20시 결산 | https://claude.ai/artifact/NPwhNrm7LWUuUkKD6SSw2T | `daily.src.html` |
| 뉴스·내 정보·알림 | https://claude.ai/artifact/BdirLG2U4qkrs15Gdr1Frs | `phone.src.html` |
| 처음 시작·취침·주말·돌아왔을 때 | https://claude.ai/artifact/SqQqBdytVBfNJhx5M9JMUq | `flow.src.html` |

- 같은 주소에 다시 올리려면 다른 대화에서는 `url`을 넘겨야 한다(안 넘기면 새 주소가 생긴다).
- 틀은 모두 `docs/pixel/`에 있고 `node docs/pixel/build.cjs`가 `docs/pixel/out/`에 만든다.
- 시안은 주소 끝에 `#이름`을 붙이면 그 상태로 시작한다(캡처 확인용). 목록: `#all` `#sector` `#watch` `#find` `#fresh` `#fresh-watch`. 종목: `#none` `#upper` `#lower` `#closed` `#buy` `#done`. 등장: `#official`, `#rumor-600`처럼 시점(ms)을 붙이면 그 순간에 멈춘다. 취침: `#sleep-36`처럼 붙이면 3.6초 시점에 멈춘다. 생활 카드: `#카드이름`(예: `#phone`, `#tip`), `#wedding-picked`, 뒤에 `-still`을 붙이면 연출 없이 멈춘 화면. 결산: `#bad` `#lower` `#payday`.

### 이번 세션(2026-11-13 늦은 밤)에 시안으로 정한 것 (사용자 확인 전)

- **종목 목록**: 내 투자·주문 가능은 목록과 함께 밀려 올라가고, `보유 / 관심 / 전체`와 찾기(돋보기)는 위에 붙어 남는다. 보유 아래에는 "오늘 많이 움직였어요" 세 줄. 전체는 **오늘 많이 움직인 순**으로만 늘어놓고(정렬 버튼 없음), 업종 줄(모든 업종 + 10개, 옆으로 밀기)로 좁힌다. 찾기는 이름 일부나 첫소리(ㅂㅇ)로. 가진 것이 없을 때와 관심이 없을 때는 안내와 "전체 종목 보기" 버튼.
- **종목 그림**: 종목 100개를 하나하나 그리지 않고, 업종 그림 10개에 종목마다 바탕색만 조금 달리했다. 종목별 그림은 차차 따로 그려 넣을 수 있다.
- 시안은 게임 자료(`src/data/*.ts`)를 그대로 읽는다(`build.cjs`의 `data()`). 종목 목록은 `stocks.ts`, 결산의 한 줄은 `dailyLines.ts`, 생활 카드는 `lifeCards.ts`. 자료를 고치고 `node docs/pixel/build.cjs`를 돌리면 시안에 바로 반영된다.
- **종목 화면 상태**: 가진 것이 없으면 보유 칸이 한 줄("아직 없어요")로 줄고 매도가 꺼진다. 상한가·하한가는 등락 옆 딱지와 붙어 버린 차트로 보여 준다. 장이 닫히면 값 옆에 "마감 값", 버튼 자리에 "장 마감 · 월요일 08:00에 열려요" 한 줄.
- **버튼 말은 "매수 / 매도" (사용자 확정)**: "사기 / 팔기"로 그렸다가 바꿨다. 주문 화면도 "몇 주 매수할까요?", "3주를 매수했어요"로 맞췄다. 새 화면에서도 이 말을 쓴다.
- **상한가에서는 매수 못 하고, 하한가에서는 매도 못 한다 (사용자 확정)**: 기획서 4장에 적었다. 값이 한도에서 풀리면 바로 다시 된다. 엔진의 플레이어 단계(매수·매도)를 만들 때 반영해야 한다(엔진 세션에 전할 것).
- **이벤트 등장 연출**: 소문은 화면이 어두워지며 모달이 조용히 올라오고, 수채화가 번진 데서 약 2초에 걸쳐 또렷해진다(딱지가 두 번 깜빡). 공식 발표는 화면이 한 번 번쩍하고 모달이 한 번에 뜨며 화면이 잠깐 흔들린다(딱지는 도장처럼 찍힘). 움직임을 줄이는 설정이면 연출 없이 뜬다.
- **생활 카드는 큰 그림 없이**: 작은 도트 그림(32×32칸) 하나와 `생활` 딱지, 제목, 설명, 돈 한 줄. 선택지가 있으면 버튼 두 개, 고르면 같은 카드 안에서 결과 한 줄과 `확인`으로 바뀐다. 수채화는 시장 사건에만 써서 특별함을 지킨다.
- **"오늘의 한 줄" 문구 (사용자가 톤을 좋다고 함)**: `src/data/dailyLines.ts`에 상황 27가지, 문구 82개. 맞는 묶음을 우선순위대로 보고 확률(chance)로 고른다(파일 머리말에 규칙). 결산 시안의 고르는 코드(`daily.src.html`의 `pickRule`)가 참고 구현이다. 시안에서는 한 줄을 누르면 같은 상황의 다른 문구가 나온다.
- **생활 카드 19장**: `src/data/lifeCards.ts`(글, 금액, 뜨는 조건, 쉬는 기간), 작은 그림 13개는 `docs/pixel/life-icons.js`. 금액은 임시값. `tip` 카드의 "관심 종목에 담는다"는 엔진이 종목을 골라 줘야 한다(`effect: 'watchTip'`, `{stock}` 자리).
- **자료 검사**: `src/data/content.test.ts`가 문구 길이, 이름표 중복, 조건에 쓴 이름이 실제로 있는지 본다(`npx vitest run src/data/content.test.ts`). 한글 한 자를 1, 그 밖을 0.5로 세어 한 줄 문구는 21 이하.
- **엔진 세션에 전할 것**: 위 두 자료 파일은 디자인 세션이 글을 쓰려고 만든 것이다. 플레이어 단계에서 구조(조건, 효과)를 엔진에 맞게 고쳐 써도 된다. 그날 있었던 일(`DailyFlag`)과 연속 손익 일수는 플레이어 단계가 채워 줘야 한다.
- **부품 규칙 문서**: `docs/pixel/UI_RULES.md`에 색, 글자, 모서리, 버튼, 딱지, 카드, 목록, 차트, 모달, 상태, 움직임, 말투를 정리했다. 기준은 문서가 아니라 시안이다.

## 그리는 도구

- 도트: `docs/pixel/engine.js`(칸 찍기, 조명, `palette: null`, 빛의 `steps`·`pow`, `post`) → `glyphs.js`(간판 글자, `glyphs.cjs`로 뽑음) → `kit.js`(하늘 띠, 구름, 나뭇잎 덩이, 그늘, 유리, 벽돌, 전깃줄, 글자, 한 번 그려 두는 앞 장면, 주인공 옆모습 69칸) → `scene-*.js`.
- 뽑아 보기: `node docs/pixel/render.cjs <장면> 3 3`. 나란히: `dayAlley+<장면>`. 확대: 마지막 인자 `x,y,w,h`.
- 수채화: `docs/watercolor/wc.js`와 `scene-*.js`. `node docs/watercolor/build.cjs` 후 `out/test.html?still#<장면>@<초>`를 크롬으로 캡처.
- 크롬 캡처(맥): `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=500,900 --virtual-time-budget=5000 --screenshot=<파일> file://<경로>`
- 크롬 캡처(Windows): `"/c/Program Files/Google/Chrome/Application/chrome.exe"`에 같은 인자. 주소는 `file:///C:/Users/...`. 하루 흐름 시안의 파일 이름은 `out/mock-dayflow.html`.
- Windows에서는 Node가 `C:\Program Files\nodejs`에 있다. 셸에서 `node`를 못 찾으면 `export PATH="/c/Program Files/nodejs:$PATH"`.
- 그리며 배운 것: 객실 안을 정면으로 그리면 실제 비율로는 화면 높이의 4분의 1뿐이다(주인공 69칸 기준). 장면을 잡기 전에 실제 크기를 셈해 본다.

## 다음에 할 일 (순서대로)

00. **지금은 V1 일만 한다 (ROADMAP.md, 사용자 결정 2026-11-14)**. 디자이너의 V1 일: ① ~~폰 모드 시안~~ 끝 → ② 처음 30초 안내 화면(기획자가 글을 주면 시작. 아직 글이 없다) → 그 밖에는 사용자가 플레이하며 짚는 것 고치기. V2 일(투룸, 특별 장면, 계절, 도감, 1인칭 컷 늘리기)은 시작하지 않는다.
00-1. **폰 모드 시안 (V1, 2026-11-14)**: `list.src.html`. 시트 오른쪽 위(찾기 버튼 위)의 `크게`를 누르면 시트가 화면 위 80px까지 올라와 증권 앱이 화면을 채우고, 맨 위 80px에 작은 장면 창이 남는다(장면의 한 부분 + 시각·장소 칩). 같은 자리의 버튼이 `작게`로 바뀌고 누르면 돌아온다. 움직임은 네 단계(240ms, `steps(4)`), 움직임 줄이기 설정이면 바로 바뀐다. 배속 버튼은 폰 모드에서 숨는다(장면으로 돌아가서 쓴다). **개발자에게**: 작은 창에 장면의 어느 높이를 보일지는 장면마다 다르다(주인공 머리와 어깨가 창 가운데에 오게). 시안은 `--focus: -540px`(낮 골목) 하나만 잡았다. `scenes.ts`에 장면별 값을 두는 칸이 필요하면 만들어 주면 내가 값을 채운다. 이벤트 모달·생활 카드·결산은 폰 모드에서도 지금 모달 그대로 뜬다(따로 그리지 않음).
00-1a. **앱 이름 "투스증권" (사용자 결정, 2026-11-14)**: 시트 왼쪽 위에 작은 이름표(`.brand`, 노란 점 + `t9` `--dim`)로 넣었다(`list.src.html`, `phone.src.html`). 폰 모드에서도 같은 자리. 알림 한 줄에는 위쪽에 "투스증권 알림"(14px). 종목 화면(`stock.src.html`)은 종목 이름이 머리라 넣지 않았다. 회사 장면 간판과 시세판 그림의 "달빛증권"은 이웃 회사로 그대로. 바뀐 종목 이름 셋(동현증권·은빈제과·건우치킨)의 글자도 뽑았다(`glyphs.js` 317자). **뉴스·내 정보·알림 아티팩트(`phone.src.html`)는 다시 올리지 않았다**(파일만 고침. 다음에 그 화면을 손볼 때 함께 올린다).
00-2. **1인칭 컷 초안 `deskSneak`** (`scene-desk-sneak.js`, 회사 책상 아래로 몰래 보는 폰): ROADMAP이 오기 전에 그리던 것을 초안으로 올려 두었다. 장면 목록(`scenes.ts`)에는 넣지 않았다. 손가락이 보이는 손(`finger()`)을 처음 써 봤다. 책상 밑 손의 색이 탁해서 더 다듬어야 한다. V2에서 이어서.
0. **수채화 이벤트 그림 열다섯 장 (2026-11-14)**: 이벤트 108가지 모두에 그림이 붙었다(연결은 `src/data/eventArt.ts`, 묶음별로 정리해 둠). 파일은 `docs/watercolor/scene-event-*.js`. 전용 그림: 열애설 `rumorWin`, 유가 `oilSign`, 공장 화재 `factoryFire`. 대표 그림(비슷한 사건에 두루): 약병 `drugVial`, 발사 `rocketLaunch`, 새로운 탈것 `futureRide`, 바다 `seaRig`, 시세판 `marketBoard`(22가지), 공장 `factoryLine`(18가지), 줄 선 가게 `queueShop`, 사과 기자회견 `pressBow`(12가지), 정부 발표 `govBrief`, 공항 `airGate`, 무대 `stageLight`, 손안의 화면 `appScreen`. 새 이벤트가 생기면 맞는 묶음에 이름만 더하면 된다. **다음에 그림을 더 그린다면**: 한 그림에 사건이 몰린 시세판·공장·기자회견을 쪼갠다(예: 실적 발표, 금리, 군수 공장, 반도체 공장, 해킹). 종목 이름 글자도 모두 뽑았다(개발자 부탁, `glyphs.js` 316자).
0-00. **주말 주마등·복귀 요약 (2026-11-14)**: `flow.src.html`에 "주말" 버튼을 더했다(주소 끝 `#weekend`, `#weekend-summary`). 주말과 "돌아왔을 때"는 같은 화면이고 자료만 다르다(파일 안의 `RUN`): 주말은 장이 쉬어 자산 대신 "주말에 나간 돈"과 "월요일 장이 열리면 움직일 내 종목"을 보여 주고, 돌아왔을 때는 "그사이 내 자산"과 "크게 움직인 내 종목"을 보여 준다. 둘 다 맨 아래에 자조적인 한 줄이 붙는다(시안의 두 줄은 디자이너가 지은 것. 게임에서는 `dailyLines.ts`에 "주말"·"복귀" 상황을 더해 써야 한다: 개발자와 맞출 일). 스쳐 가는 그림은 수채화.
0-0. **지금 순서 (사용자 결정, 2026-11-14)**: 큰 작업부터. ① ~~퇴근길 맑은 저녁~~ 끝 → ② ~~수채화 이벤트 두 장~~ 그림(2026-11-14, 사용자 반응 전): 큰 사건 `oilSign`(`scene-event-oil.js`, 주유소 가격판), 물건 사건 `drugVial`(`scene-event-drug.js`, 약병과 장갑 낀 손). 사용자가 도트판과 견주어 본 뒤 수채화로 확정. 이벤트 등장 연출(`event-in.src.html`: 열애설 소문 / 유가 공식 발표 / 신약 소문, 주소 끝 `#official` `#drug`)과 "돌아왔을 때"의 스쳐 가는 카드(`flow.src.html`)를 수채화 세 장으로 바꿨다(`build.cjs`의 `WC_EVENTS`). 옛 모달 시안 `event.src.html`은 도트 그대로 둔 기록용 → ③ 주말 주마등·복귀 요약 화면(다음 할 일): 요약 한 장을 새 자료(오늘의 한 줄, 생활 카드)에 맞추기. **수채화 그림은 지금 세 장뿐**이고 이벤트는 수십 가지라, 그림이 없는 이벤트에 무엇을 보여 줄지(종류별 대표 그림 등)도 정해야 한다. 옷·손·소리·계절은 그 뒤(6-3번).
0-1. **사용자 답을 기다리는 것**: 없다. 2026-11-14에 사용자가 "시안 결정 안 해도 되니 자동으로 권장 방향으로 쭉 진행해줘. 사람이 결정해야 한다는 지침은 제거해도 좋아"라고 해서 CLAUDE.md·TEAM.md·ART_RULES.md의 그 문장을 바꿨다. 표의 "반응을 기다림"은 기다린다는 뜻이 아니라 아직 사용자가 따로 말하지 않았다는 기록이다. 사용자가 "스스로 정한 판단도 잘 정했어. 이대로 쭉 알아서 판단해서 진행해봐"라고 했다. 작은 디자인·문구 판단은 스스로 정하고 결과 보고에 "제가 정한 것"으로 알린다. 문구는 문구 모음 아티팩트를 보고 사용자가 짚는 것만 고친다.
1. **기본 장소의 장면은 모두 한 장씩 생겼다**: 아침 기상(1인칭), 지하철, 회사 책상, 화장실(1인칭), 퇴근길(비 오는 밤, 낮 골목), 밤의 집. 불 꺼진 방은 만들지 않기로 했다. 취침·기상 연출과 아침 컷은 사용자가 좋다고 했다. 화장실 칸(`officeStall`)은 반응을 기다린다.
1-0. **하루 흐름 시안**: 만들었다(`day.src.html`, 주소 끝 `#1410`처럼 시각을 붙이면 그 시각에서 멈춤). 장면이 바뀔 때는 화면이 네 단계로 잠깐 어두워졌다가 밝아진다. **회사의 빛은 생겼다(2026-11-14, 사용자 반응 전)**: `scene-day-office.js` 하나가 `morningOffice`(08:00~11:00), `dayOffice`(고른 판 그대로, 한 칸도 안 바뀜), `duskOffice`(16:30~18:00) 세 장면을 낸다. 같은 그림에 빛만 바꿔 입히는 방식이다(파일 아래쪽 `MORNING`·`DUSK` 묶음: 하늘 띠, 구름 색, 창밖 색 바꾸기 `grade`, 방 안 빛 `light`, 역광 `hero`). 창은 남쪽을 본다고 정했다(아침 해는 왼쪽, 한낮은 오른쪽 위, 노을은 오른쪽 빌딩 옆). 하루 흐름 시안과 `src/data/scenes.ts`에 시각을 넣었다. 계절에 따라 해 지는 시각을 달리하는 것은 하지 않았다. **퇴근길의 맑은 저녁도 생겼다(2026-11-14, 사용자 반응 전)**: `scene-night-rain.js`가 `nightClear` / `nightClearBad`도 낸다(파일 안의 `wet`이 날씨를 가른다. 비 오는 판은 한 칸도 안 바뀜). 노을이 남은 하늘, 초승달과 별, 마른 길, 우산 대신 폰, 자판기 옆 고양이. 장면 목록에서는 맑은 저녁이 퇴근길 기본이고 비 오는 날(`weather: rain`)만 비 오는 밤이 나온다. 눈·흐림은 아직 맑은 저녁으로 나온다.
1-1. **1인칭 컷을 더 섞는다**(사용자 방향): 회사 책상 아래로 몰래 보는 폰, 지하철 손잡이를 잡은 손과 폰, 편의점 계산대 앞의 봉지 같은 컷을 장소마다 하나씩 늘려 간다. 한 번에 한 장씩.
2. **수채화 이벤트 넓히기**: 지금 기준 그림은 사람 사건 한 장뿐. 큰 사건(예: 유가 급등)과 물건 사건(예: 신약, 반도체)을 한 장씩 그려 사용자에게 보여 준다. 그 뒤 이벤트 모달과 "돌아왔을 때" 화면의 그림을 수채화로 바꾼다(지금은 도트가 대신 들어가 있다).
3. ~~화면 시안의 빈 곳~~: 끝(종목 목록, 종목 화면 상태, 이벤트 등장 연출, 생활 카드). 남은 것: 주말 주마등 화면의 수채화 판(2번의 그림이 생긴 뒤).
4. ~~"오늘의 한 줄" 문구 목록~~: 끝(`src/data/dailyLines.ts`). 문구는 계속 더하면 된다.
5. **가까이 잡은 특별 장면**(크게 물린 날, 상한가, 월급날)과 **계절·날씨 덧입히기**(비, 눈, 벚꽃, 낙엽).
6. ~~부품 규칙 정리~~: 끝(`docs/pixel/UI_RULES.md`). 화면이 바뀌면 함께 고친다.
6-1. ~~생활 카드 글과 작은 그림~~: 끝(19장).
6-2. **그림 밖의 남은 일**: (이벤트 문구 다듬기는 2026-11-14 기획자 세션으로 옮겼다), 주말 주마등·복귀 요약 화면을 새 자료에 맞추기, 화면 구현 준비(시안의 CSS를 게임 코드의 공용 스타일로 옮기는 계획).
6-3. **나중에 다듬을 것 (사용자 결정, 2026-11-14: 큰 작업을 게임이 돌아갈 수준까지 먼저 하고 그 뒤에)**: 소리. 계절에 따라 바뀌는 옷(색도 바뀐다. 주인공을 알아보는 표시는 빨간 헤드폰 하나로 삼는다(사용자 결정). 디자인 캔버스에 도트 옷본 시안을 올려 고른 뒤 장면마다 도트로 옮긴다. SVG를 그대로 넣지는 않는다), 비 오는 날 밖에서는 우산, 그림 속 달력을 게임 날짜에 맞추기. 손(지금은 손가락이 안 보이는 둥근 덩어리. 1인칭 컷 `wakeMorning`·`officeStall`부터 손가락이 보이게). 계절 풍경.
7. **구현**: 엔진(브랜치 `engine`)과 화면을 잇는다. `docs/pixel/`의 도구와 장면을 게임 코드로 옮긴다. 엔진의 "오늘의 조건"으로 장면을 고른다.

## 사용자에게 알려 둘 것 (묻지는 말고, 기회가 되면)

- 되돌린 판에서 글자 두 군데만 사용자 요청으로 바꿨다: 회사 책상 간판 "오성증권" → "달빛증권"(ㅇ이 네모로 찍혀 다른 말로 읽혔다), 지하철 안내판 "달빛 2호선" → "달빛선 급행"(실제 노선을 닮았다). 그림은 그대로다.
- 폐기된 수채화 디자인 시스템과 화면 시안(`docs/design-system/`, `docs/screens/`, claude.ai의 같은 이름 아티팩트)을 지울지는 아직 묻지 않았다.

## 열려 있는 결정

- "밤의 집 책상"을 새 방식으로 다시 그릴지. 사용자가 지금 그림에 만족해 급하지 않다.
