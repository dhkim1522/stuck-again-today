# 디자이너 인수인계

디자인 서브에이전트가 읽는 인수인계. 서브에이전트는 맡을 때마다 새로 불려 최신 main의 임시 폴더에서 일하고, 끝낼 때 이 파일의 "지금 할 일"을 고쳐 함께 올린다. 공통 규칙은 [TEAM.md](../TEAM.md). 그림을 그릴 때는 [docs/pixel/ART_RULES.md](../docs/pixel/ART_RULES.md)도, 폰 화면을 만들 때는 [docs/pixel/UI_RULES.md](../docs/pixel/UI_RULES.md)도 읽는다. `src/data/`의 글을 고치면 올리기 전에 `npx vitest run src/data/content.test.ts`.

## 받은 부탁

- (메인, 2026-11-14, 테스트 지적) ① 차 안 장면(`scene-drive.js`) 폰이 게임 값 `o`를 읽게(개발이 넘김, 특별 장면과 같은 칸). ② 겨울 차 출근길이 가을과 거의 같다: 창밖 겨울 티(앙상한 나무, 김 서린 유리 등). ③ 월급날 장면 폰은 월급 한 줄만 받게 됐다(잔액을 실제 현금과 맞추려고). 허전하면 "다음 달 1일 월세" 같은 예고 줄을 화면에서 보완.

- (개발자, 2026-11-14, V2-3·V2-4) ① **특별 장면 칸**: `scenes.ts`의 줄에 `moment: ['payday']`처럼 달면(`upperDay` 상한가 날, `bigLoss` 크게 물린 날, `bigWin` 대박 날, `payday` 월급날) 그날 그 장면이 먼저 나옵니다(우선순위·7거래일 쉬기는 게임이 함). 장소는 퇴근길·밤의 집 권장. ② **사건 도감**: 본 사건·결말 기록은 끝났습니다. 화면 시안을 주시면 붙이겠습니다(칸: 수채화, 짧은 이름, 처음 본 날, 종목, 그때 들고 있었나, "결말 3개 중 1개", 진행 "108 중 23" 층별, 못 본 칸은 물음표).

- (개발자, 2026-11-14, V2-2) **앱 아이콘**: 홈 화면에 설치할 수 있게 했고, 아이콘은 임시입니다(노란 판에 간판 글자 "물", `public/icon-192.png`·`icon-512.png`·`apple-touch-icon.png`). 정사각 도트 아이콘을 그려 이 세 파일(192, 512, 180px)을 바꿔 주세요. 512는 둘레가 잘려도 괜찮게(가운데 80% 안에 그림).

- (개발자, 2026-11-14, V2-1) 갈림길이 게임에서 동작합니다(천만 원을 처음 넘은 아침에 "투룸으로 이사할까?"). 부탁 둘: ① **투룸 집 장면**: 그리면 `scenes.ts`에 `variant: 'tworoom'`을 단 줄을 더해 주세요(예: `{ scene: 'tworoomNight', place: 'home', variant: 'tworoom' }`, 아침 기상판도 같은 식으로. 같은 구체성이면 목록에서 먼저 나온 줄이 이기니 기본 줄보다 위에). ② **갈림길 카드 시안**: 지금은 생활 카드 모양을 빌려 `갈림길` 딱지, 단계 이름, 제목, 본문, 버튼 둘(세로로)이고, 고르면 결과 한 줄과 "한 번 나간 돈"·"달마다 월세·관리비" 줄이 나옵니다. 화면 확인 `#0805-d1-rich-still`.

- (메인 세션, 2026-11-14) 지금은 V2. 할 일과 순서는 ROADMAP.md V2 표, 규칙은 기획서 6장 "자산 단계와 갈림길"과 7장 "V2 세부 기획". 게임 속 글을 쓰기 전에 [CONTENT_RULES.md](../CONTENT_RULES.md)를 읽는다. 생활 카드·오늘의 한 줄에 숨은 이름을 넣으면(4장 표의 규칙대로) 보고에 적는다(메인 세션이 표에 더한다).
- 매수·매도 버튼 자리(왼쪽 매도, 오른쪽 매수)는 사용자가 지금대로 두기로 했다. 폰 모드(크게/작게)는 뺐다(`list.src.html`의 시안은 기록용).

## 지금 할 일 (새 세션이 바로 이어서)

지금은 V2. 특별 장면 넷(V2-4)과 차 안 출퇴근(V2-6)까지 올라가 있다. 시안은 사용자 결정을 기다리지 않고 권장 방향으로 정해 진행하고, 보고에 "제가 정한 것"으로 알린다. 그릴 때마다: 캡처로 직접 확인 → 데이터 연결 → 시안 올림 → 이 문서 갱신 → 자기 파일만 이름으로 커밋 → `git fetch` → `git rebase origin/main` → `git push origin HEAD:main`. Windows에서는 `export PATH="/c/Program Files/nodejs:$PATH"`, 크롬은 `/c/Program Files/Google/Chrome/Application/chrome.exe`. 파일이 CRLF라 여러 줄 고칠 때는 줄바꿈을 맞춘 node 스크립트로 고친다.

1. **겨울 남은 것 (V2-5)**: 집 장면의 겨울(`scene-home-night.js`·`scene-wake-morning.js` 창밖에 눈, 투룸 판 포함), 회사 안 겨울 옷(`scene-day-office.js`, 의자에 건 패딩), 눈 오는 회사에 햇빛 줄기가 그대로인 것, 그다음 크리스마스·연말 장식(편의점 창의 전구 등). 확인: 원래 장면이 한 칸도 안 바뀌었는지 고치기 전후 md5를 견준다(`node docs/pixel/render.cjs <장면> 3 1` 뒤 `md5sum`). 시안은 `winter.src.html`의 `LIST`에 줄을 더해 같은 주소(https://claude.ai/artifact/1Z5jCPJqy6VYPxJ8ifKB7W)에 `url`을 넘겨 다시 올린다.
2. ~~V2-3 도감 화면~~: 끝(000-7). 개발자가 게임에 붙인 뒤 캡처를 보고 어긋난 데를 고친다.
3. **V2-7 이벤트 단계별 그림 — 이어서**: 앞 여섯 사건(실적·대선 테마주·대주주 매각·자사주·유상증자·인수합병설)과 큰손 소문까지는 끝(000-8). 남은 순서: 유튜버 추천주(소문: 방송 화면 / 후속: 구독 취소) → 새벽 SNS 막말(발표: 새벽 폰의 글 / 해명: 지워진 글과 캡처) → 횡령(발표 / 추가 횡령: 주차장의 차 세 대 / 해명) → 큰손 매수설의 공시·부인(지금은 시세판) → 공장 화재의 재가동 → 인수합병설의 부인(세무 조사 상자). 방법은 000-8과 같다: `docs/watercolor/scene-event-*.js`에 그리고, `node docs/watercolor/build.cjs` 뒤 `out/test.html?still#<장면>@4`를 크롬으로 캡처(Windows 헤드리스는 창 너비가 500 아래로 안 줄어 `--window-size=500,260 --force-device-scale-factor=2`로 찍으면 그림이 가운데 71~429에 온다), `eventArt.ts`의 `stages`에 잇고, `gallery.src.html`의 `CARDS` 맨 앞에 더해 https://claude.ai/artifact/91vJJ21XAh4NAx7Pv6odpG 에 `url`을 넘겨 다시 올린다. **개발 몫(아직)**: 화면이 `eventArtFor(item.template, item.stage)`를 쓰게 바꾸기(아래 000-8).
4. **정해진 일 사이사이 (사용자 요청, 시키지 않아도 계속)**: 이벤트 그림(수채화)과 배경 장면(도트)을 늘린다. 다음 후보: 해킹·정보 유출(기자회견에서 떼기), 정치 테마(유세장), 유튜버 추천(방송 화면), 인수합병(악수), 배터리(공장에서 떼기), 가상화폐. 도트는 1인칭 컷(지하철 손잡이와 폰, 편의점 계산대)과 낮 골목 `dayAlley`의 겨울, 특별 장면의 집 판(월급날 밤의 집: 통장 앱과 배달 앱을 번갈아 보는 컷).

개발에 넘긴 것: 투룸 장면 이름 규칙(`homeNight` → `homeNightTwo`, `wakeMorning` → `wakeMorningTwo`)과 갈림길 카드·자산 단계 시안 치수(게임에 들어감, 0c0aced). 게임에서 겨울·투룸 장면이 실제로 그려지는지는 아직 확인되지 않았다. **특별 장면(V2-4, 2026-11-14)**: `scenes.ts` 맨 위에 `moment` 줄 여섯을 넣었다. `moment` 줄 우선과 폰 값 `o` 넘기기는 개발이 끝냈고(f2ff520), `scene-special.js`가 `o.name`·`o.price`·`o.change`·`o.amount`·`o.rows`(물린 날 가진 종목 셋)·`o.pay`·`o.start`(월급날 알림과 잔액)를 모두 읽는다. 값이 없으면 예시가 나온다. **차 안 출퇴근(V2-6, 2026-11-14)**: 장면 이름 뒤에 `Car`를 붙이는 규칙(`App.tsx`의 `variantScene`)대로 13개를 만들어 `scenes.ts`는 고치지 않았다. 갈림길 카드의 작은 차 그림은 `life-icons.js`의 `car`(32×32)로 그려 두었다. **개발 몫**: `src/ui/ForkCard.tsx`의 임시 `Car()`를 `drawLifeIcon(g, 'car')`(`src/ui/pixel.ts`)로 바꾸면 된다. 특별 장면 넷에는 `Car` 판이 없어 차를 산 사람도 상한가 날·월급날에는 걸어가는 1인칭 컷(편의점 불빛)이 나온다(차 안 판은 나중에).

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
| 수채화 이벤트 그림 서른한 장 (이벤트 108가지 모두. 맨 앞 열두 장이 V2-7 단계별 그림) | https://claude.ai/artifact/91vJJ21XAh4NAx7Pv6odpG | `docs/watercolor/gallery.src.html` → `node docs/watercolor/build.cjs` → `out/gallery.page.html`. 장면 하나만 보려면 `out/test.html?still#earningsBeat@4` |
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
| **겨울 장면 모음** (눈 오는 퇴근길·출근길·회사, 겨울 옷. 버튼으로 바꿔 봄) | https://claude.ai/artifact/1Z5jCPJqy6VYPxJ8ifKB7W | `winter.src.html` → `out/mock-winter.page.html` (주소 끝 `#snow-bad` `#winter` `#subway` `#office` `#office-dusk`, 뒤에 `-still`을 붙이면 멈춘 화면) |
| **특별 장면 넷** (상한가 날·월급날·크게 물린 날·대박 날, 퇴근길 둘의 겨울 판. 버튼으로 바꿔 봄) | https://claude.ai/artifact/2PnuUbwN4KHsuN6dmUdVjL | `special.src.html` → `out/mock-special.page.html` (주소 끝 `#limit` `#payday` `#loss` `#jackpot` `#limit-winter` `#payday-winter`, 뒤에 `-still`은 3초에서 멈춘 화면, `#loss-84`처럼 숫자는 그 0.1초 단위 시각에서 멈춤) |
| **차 안 출퇴근** (V2-6, 차를 산 사람의 출근길·퇴근길 1인칭. 맑음·비·눈·겨울·물린 날, 갈림길 카드의 작은 차 그림. 버튼으로 바꿔 봄) | https://claude.ai/artifact/5jyNhWdSHkCTRSGfjeFh8t | `drive.src.html` → `out/mock-drive.page.html` (주소 끝 `#morning` `#evening` `#evening-bad` `#rain` `#rain-bad` `#snow` `#winter` `#rain-winter` `#morning-snow` `#morning-winter`, 뒤에 `-still`은 3초에서 멈춤, `#rain-3`처럼 숫자는 그 0.1초 단위 시각(와이퍼는 0.3초)) |
| **사건 도감** (V2-3: 내 정보의 들머리, 108칸 도감, 결말 도장, 자세히 보기, 처음 0개) | https://claude.ai/artifact/6Nr9DNKmZgmzEk3bAJHAuB | `codex.src.html` → `out/mock-codex.page.html` (주소 끝 `#me` `#dex` `#dex-company` `#detail` `#detail-<사건 id>` `#empty`, 뒤에 `-still`은 멈춘 화면, `#dex-scroll1500-still`처럼 숫자는 그만큼 내려서 멈춤) |
| **갈림길 카드와 투룸, 내 정보의 자산 단계** (V2-1) | https://claude.ai/artifact/UuU7kFb5KtPSgVGSBKDrgy | `milestone.src.html` → `out/mock-milestone.page.html` (주소 끝 `#yes` `#no` `#night` `#me` `#me2`, 멈춘 화면은 `#card-still`처럼 `-still`) |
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

000. **지금은 V2 (사용자 결정, 2026-11-14)**. 순서: ① 겨울(눈·겨울 옷) → ② 갈림길 카드와 투룸 → ③ 특별 장면 넷 → ④ 도감 화면 → ⑤ 단계별 그림. 사이사이 **이벤트 그림(수채화)과 배경 장면(도트)을 시키지 않아도 계속 늘린다**(사용자 요청 2026-11-14: 샌드박스 게임처럼 컷이 풍부하게). 한 장 그릴 때마다 캡처 확인 → `eventArt.ts`/`scenes.ts` 연결 → 갤러리 다시 올림 → 이 문서.
000-8. **V2-7 이벤트 단계별 그림, 첫 열두 장 (2026-11-14)**. 새 수채화 열두 장: 단톡방 `scene-event-chat.js`(`chatRoom({title, members, lines})` 틀 하나에 글만 바꿔 `earningsRumor`·`celebRumor`·`maRumor`), 실적 책상 세 판 `scene-event-earnings.js`(`desk(mode)`: 대표 `earningsDesk`는 한 칸도 안 바뀜, `earningsBeat` 흑자, `earningsMiss` 적자·식은 빛·구긴 종이), 유세장 `rallyCrowd`(`scene-event-rally.js`), 내려가는 엘리베이터 `elevatorDown`(`scene-event-elevator.js`, 주인공이 나온다), 노을 창의 회장 `chairmanDusk`(`scene-event-blocksale.js`), 드럼통 소각 `burnDrum`(`scene-event-buyback.js`), 윤전기 `printPress`와 빈 금고 `emptySafe`(`scene-event-rights.js`), 체결식 악수 `handshakeDeal`(`scene-event-handshake.js`). **연결 모양(제가 만든 칸)**: `eventArt.ts`의 `EventArt`에 `stages?: Record<단계 이름, {scene, alt}>`를 더하고 `eventArtFor(template, stage)`를 내보냈다. 바깥 `scene`은 대표 그림(도감 칸에도 이것)이고 적지 않은 단계는 대표 그림으로 떨어진다. 이은 것: `earnings`(rumor/beat/miss, 대표 흑자), `earnings-shock`(적자 책상), `political-theme`(대표 유세장, deny 엘리베이터), `block-sale`, `buyback`, `rights-offering`(대표 윤전기, cancel 금고), `ma-target`(대표 악수, rumor 익명방), `celeb-buy`(대표 단톡방, filed·nope 시세판). 시세판은 13→9가지. **개발 몫**: `src/ui/EventModal.tsx`·`BackView.tsx`·`back.ts`·`App.tsx`의 `EVENT_ART[item.template]`를 `eventArtFor(item.template, item.stage)`로 바꾸면 단계별 그림이 뜬다(`NewsItem.stage`가 이미 있다). 도감(`docs/pixel/build.cjs`)은 `.scene`·`.alt`만 읽어 그대로 된다. **제가 정한 것**: ① 실적은 같은 책상의 다른 결말(빛·도장·막대·커피 김만 다름) ② 대선 테마주 해명은 글("엘리베이터로 내려온다")을 그대로 그린 엘리베이터 안의 주인공, 층 표시 29→1 ③ 자사주 소각은 말 그대로 드럼통에 주권을 태움, 창 안 직원의 "우리 성과급은?" ④ 대주주 매각의 단서는 서명한 계약서와 ICN 꼬리표 여행 가방 ⑤ 큰손 매수설의 대표를 시세판에서 단톡방으로(도감에 시세판이 여럿이던 것을 줄이려고) ⑥ 단톡방 대화·유세 문구·회사 이름(달빛고무, 달빛인쇄, 달빛그룹×새싹)은 지은 것. 갤러리(위 표)의 머리말과 "제가 정한 것"도 고쳤다. **남은 것**: 위 3번.
000-7. **V2-3 사건 도감 화면: 끝 (2026-11-14)**. `docs/pixel/codex.src.html`(`build.cjs`에 한 묶음: 수채화 `scene-event-*.js` 전부, `events.ts`의 이름·층·결말, `eventArt.ts`의 연결을 끼운다). 시안은 위 표. 치수·색·상태는 `handoff/engine.md` "받은 부탁"에 적었다. **제가 정한 것**: ① 여는 자리는 **내 정보 탭 안**(자산 단계 아래 카드 "사건 도감 108 중 23 ›"). 탭은 넷으로 사용자가 정했고 도감은 가끔 보는 것이라 탭을 늘리지 않았다. ② 칸은 **두 줄 격자**(171×114 수채화). 세 줄로 하면 그림이 111px로 줄어 수집하는 맛이 죽고 긴 이름이 넘친다. 대신 층별 고르기 버튼으로 긴 목록을 줄인다. ③ 결말 도장은 그림 오른쪽 아래에 사진에 찍은 듯 얹고(노란 체크 / 빈 테두리), "보유" 딱지는 그림 왼쪽 위. ④ 못 본 칸은 누를 수 없고 물음표와 층 이름만(기획서 그대로). 못 본 결말의 제목도 자세히 보기에서 숨긴다("아직 못 본 결말"). ⑤ 처음(0개)에는 진행 카드 아래에 안내 한 줄. **눈에 띈 것**: 개별 기업 칸에 같은 대표 그림(시세판 등)이 여럿 나란히 보인다. V2-7 단계별·전용 그림이 늘면 저절로 나아진다. 시안의 본 사건 23개는 가짜 기록(`SEEN`).
000-6. **V2-6 차 안 출퇴근: 끝 (2026-11-14)**. `docs/pixel/scene-drive.js` 하나가 운전석 1인칭 컷 13개를 낸다(`draw(S, t, o)`의 `o.night`·`o.weather`·`o.winter`·`o.bad`로 가른다): 출근길 `morningSubwayCar`·`morningSubwaySnowCar`·`morningSubwayWinterCar`, 퇴근길 `nightClearCar`·`nightRainCar`·`nightSnowCar`·`nightWinterCar`·`nightRainWinterCar`와 각각의 `…BadCar`. 밖(아침: 강 위 다리의 정체, 왼쪽 철교의 달빛선 / 저녁: 빨간불 앞 큰길, 마주 오는 전조등, 횡단보도, 편의점·치킨·노래방) → 유리(빗방울·와이퍼 4초 주기·눈·햇빛 줄) → 차 안(A필러, 선바이저, 하이패스, 룸미러와 걸어 둔 빨간 헤드폰, 대시보드·송풍구·비상등·주차 번호판, 거치대의 폰, 계기판, 운전대, 손) 순서로 그린다. 움직임: 와이퍼, 빗방울이 다시 맺힘, 앞차 브레이크등·깜빡이, 신호등(24초: 빨강 14 → 초록 8 → 노랑 2), 마주 오는 전조등, 횡단보도 행인, 버스가 28초에 걸쳐 앞질러 감, 배달 오토바이 16초마다, 전철 30초마다, 갈매기, 헤드폰 흔들림, 계기판 우회전 깜빡이, 폰 차트 끝점, 겨울 배기 김. **제가 정한 것**: 폰은 대시보드 거치대(내비 대신 증권 앱), 헤드폰은 룸미러에 걸어 둠(운전 중엔 못 쓰니), 초록불이어도 앞차는 안 감, 물린 날은 오른손이 핸들을 놓고 매수 버튼을 콕콕 누름, 차는 빨강(카드 그림과 같은 색). 게임 HUD(시계 x≤114·y≤41, 배속·시험 x≥133·y≤86, 폰 시트 y≥364)가 덮는 자리에는 중요한 것을 두지 않았다(헤드폰은 그래서 줄을 길게 늘여 y 46~70에). 함께 한 것: ① 겨울 비 퇴근길 옥상 전광판(`scene-night-rain.js`)이 시험 버튼에 가려 난간 높이(y 93)로 내리고 그 아래 창을 조금 내렸다(밤 퇴근길 열 장면 모두 그 두 칸만 바뀜) ② `scene-special.js`가 게임 값 `o.pay`·`o.start`·`o.rows`를 읽음(게임 캡처 `#1830-moment-payday-still`, `#1930-moment-bigloss-still`로 확인). **남은 것**: 특별 장면 넷의 차 안 판, 차 안 출퇴근의 크리스마스 장식.
000-5. **V2-4 특별 장면 넷: 끝 (2026-11-14)**. `scene-special.js`를 다듬어 시안(위 표)으로 올리고 `scenes.ts`에 `moment`로 이었다(`specialLimitUp`·`specialPayday`는 퇴근길 `commuteHome`, `specialBigLoss`·`specialJackpot`은 집 `home`. 퇴근길 둘은 겨울 판 `…Winter`가 따로 있어 `season`으로 가른다). 고친 것: ① 엄지를 화면 위가 아니라 폰 아래 테두리를 받치게 내렸다(`holdPhone`) ② 물린 날의 천장: 줄무늬 벽지, 몰딩 띠(밝은 선 + 그늘), 꺼진 사각 LED 방등, 화재감지기(빨간 점이 3초마다 깜빡), 스프링클러. 폰 화면은 전용 `lossScreen`("내 투자", 오늘 -8.2%, -412,000원, 하루 선, 파란 종목 셋) ③ 월급날 배경: 가로등, 버스 정류장(광고판·도착 전광판의 흐르는 주황 글자), 신호등(빨강→초록, 끝에 깜빡), 13초마다 지나가는 버스 불빛 ④ 대박 날 폰을 왼쪽(`fx=12`)으로, 젓가락·물티슈는 피자 아래로 ⑤ 겨울 소매 `PUFF`(흰 패딩 + 누빔 솔기 + 초록 니트 소맷단). `sleeve`·`cuff`가 옷 묶음(`HOOD`·`HOOD_DIM`·`PUFF`)을 받는다. **제가 정한 것**: 집 안 둘은 겨울에도 같은 옷(난방). 물린 날 폰은 종목 하나가 아니라 "내 투자" 화면(하루 -7%는 계좌 얘기라서). 월급날 신호등·버스는 폰 뒤에서 흐리게만. **남은 것**: 게임에서 실제로 뜨는지 확인(테스트 몫), 폰 화면 값 넘겨받기와 `moment` 우선순위(개발 몫, 위 "개발에 넘긴 것").
000-4. **V2-4 특별 장면 넷: 초안까지 (2026-11-14, 초안 기록. 다듬은 것은 000-5)**. `docs/pixel/scene-special.js`에 1인칭 컷 넷: `specialLimitUp`(상한가 날, 퇴근길: 폰에 상한가, 불끈 쥔 주먹), `specialPayday`(월급날, 퇴근길: 월급이 들어오고 줄줄이 빠지는 알림, 잔액이 따라 움직임. 13초 한 바퀴), `specialBigLoss`(크게 물린 날, 집: 누워서 본 천장과 내려다보는 고양이, 11초마다 폰을 얼굴에 떨어뜨림), `specialJackpot`(대박 날, 집: 책상 위 치킨·피자·맥주, 고양이 발이 슬쩍). 뽑아 보기: `node docs/pixel/render.cjs specialLimitUp+specialPayday 5 3`. **아직 `scenes.ts`에 넣지 않았고 시안도 올리지 않았다.** 다듬을 것: ① 엄지가 `매도` 버튼과 `잔액` 글자를 가린다(엄지를 아래로 내리거나 글자 자리를 옮김) ② 물린 날의 천장이 방으로 덜 읽힌다(벽 모서리 선, 천장 등을 더 또렷하게. 투룸이면 벽 색도) ③ 월급날 배경이 심심하다(현금인출기나 버스 정류장 불빛) ④ 대박 날 닭다리가 폰을 가린다(폰을 왼쪽으로) ⑤ 겨울 옷 소매 판. 다듬은 뒤 `scenes.ts`에 `special` 조건으로 잇고(개발자가 조건 이름을 정하면), 겨울 장면 모음처럼 버튼으로 바꿔 보는 시안 한 장으로 올린다. 간판 글자를 더 뽑았다(`glyphs.js` 334자: 값·관·돈·알·익·률, 쉼표·느낌표·물음표 등).
000-3. **V2-1 갈림길 카드와 투룸 (2026-11-14)**. 투룸 장면: `homeNightTwo`(`scene-home-night.js`), `wakeMorningTwo`(`scene-wake-morning.js`). 둘 다 `o.room === 'two'`로 갈린다(원룸 판은 한 칸도 안 바뀜). 바뀌는 것: 옅은 쑥색 벽지와 흰 천장 몰딩·걸레받이(팔레트 `PAL2`), 오른쪽에 **불 꺼진 빈 방으로 난 문**(건너편 벽에 창 하나, 바닥에 상자 하나, 전구는 아직 안 달았다. 카드 글의 "창문이 두 개다", "채울 것은 없다"), 정장은 왼쪽 벽으로(액자 자리), 사원증은 그 아래로, 못 건 액자는 풀지 않은 이삿짐 상자에. 가구·주인공·고양이는 그대로. 카드와 자산 단계 막대는 시안 `milestone.src.html`(개발자 부탁에 치수를 적었다). **남은 것**: 투룸의 겨울·눈 판, 차 갈림길의 차 안 출퇴근 장면(V2-6, 아직 꺼 둠), 빈 방이 조금씩 채워지는 판(나중에).
000-2. **V2-5 겨울: 눈과 겨울 옷 (2026-11-14)**. 겨울 옷본은 `kit.js`의 `HERO_WINTER` / `HEROMAP_WINTER`(무릎까지 오는 흰 롱패딩, 초록 목도리 `u`·`U`. 여름 옷본에서 자락을 늘이고 목도리를 두른다). **퇴근길**(`scene-night-rain.js`, `snow`·`winter` 두 깃발): `nightSnow` / `nightSnowBad`(쌓인 눈 `CAPS` 목록, 눈밭 길 `drawGroundSnow`, 눈사람·눈삽·맨홀 김, 내리는 눈 `snowfall`, 물린 날은 머리·어깨·가방에 눈), `nightWinter` / `nightWinterBad`(맑은 저녁 + 겨울 옷 + 입김), `nightRainWinter` / `nightRainWinterBad`. **출근길**(`scene-morning-subway.js`): `morningSubwayWinter`(옷만), `morningSubwaySnow`(흐린 하늘, 지붕의 눈, 뒤로 흐르는 눈). **회사**(`scene-day-office.js`): `dayOfficeSnow` / `morningOfficeSnow` / `duskOfficeSnow`(창밖만: 흐린 하늘, 옥상·난간의 눈, 내리는 눈. 회사 안의 옷은 그대로). 원래 장면들은 한 칸도 안 바뀜(md5 확인). `scenes.ts`에 조건을 이었다(눈 = `weather: snow`, 겨울 옷 = `season: winter`. 눈 줄을 겨울 줄보다 위에 둬서 같은 점수면 눈이 이긴다). **남은 것**: 집 장면(밤의 집·아침 기상)의 겨울(창밖 눈, 이불·난로), 회사 안 겨울 옷(의자에 건 패딩), 낮 골목 `dayAlley`의 겨울, 크리스마스·연말 장식(편의점 창의 전구, 케이크 상자), 눈 오는 날 회사 책상에 햇빛 줄기가 그대로인 것.
000-1. **수채화 넷 더 (2026-11-14)**: 시세판·공장에 몰린 사건을 나눴다. 금리·환율 `centralBank`(`scene-event-bank.js`, 3가지), 실적·배당·자사주·증자·분할 `earningsDesk`(`scene-event-earnings.js`, 6가지), 반도체 `cleanRoom`(`scene-event-chip.js`, 5가지), 방산 수출 `tankDock`(`scene-event-tank.js`, 4가지). 시세판은 13가지, 공장은 9가지로 줄었다. 금리 판과 실적 도장은 오름·내림이 번갈아 나온다(오르는 사건과 내리는 사건에 함께 쓰려고). **다음 후보**: 해킹·정보 유출(기자회견에서 떼기), 정치 테마(유세장), 유튜버 추천(방송 화면), 인수합병(악수), 배터리(공장에서 떼기), 가상화폐.

00. **지금은 V1 일만 한다 (ROADMAP.md, 사용자 결정 2026-11-14)**. 디자이너의 V1 일: ① ~~폰 모드 시안~~ 끝 → ② ~~처음 안내 한 줄 시안~~ 끝(00-1d) → 그 밖에는 사용자가 플레이하며 짚는 것 고치기. V2 일(투룸, 특별 장면, 계절, 도감, 1인칭 컷 늘리기)은 시작하지 않는다.
00-1. **폰 모드 시안 (V1, 2026-11-14)**: `list.src.html`. 시트 오른쪽 위(찾기 버튼 위)의 `크게`를 누르면 시트가 화면 위 80px까지 올라와 증권 앱이 화면을 채우고, 맨 위 80px에 작은 장면 창이 남는다(장면의 한 부분 + 시각·장소 칩). 같은 자리의 버튼이 `작게`로 바뀌고 누르면 돌아온다. 움직임은 네 단계(240ms, `steps(4)`), 움직임 줄이기 설정이면 바로 바뀐다. 배속 버튼은 폰 모드에서 숨는다(장면으로 돌아가서 쓴다). **개발자에게**: 작은 창에 장면의 어느 높이를 보일지는 장면마다 다르다(주인공 머리와 어깨가 창 가운데에 오게). 시안은 `--focus: -540px`(낮 골목) 하나만 잡았다. `scenes.ts`에 장면별 값을 두는 칸이 필요하면 만들어 주면 내가 값을 채운다. 이벤트 모달·생활 카드·결산은 폰 모드에서도 지금 모달 그대로 뜬다(따로 그리지 않음).
00-1e. **마이너스 통장 날의 한 줄** (2026-11-14): `dailyLines.ts`에 `minus-cash` 묶음(문구 넷). 개발자가 증권 앱 개편·주말과 돌아옴 한 줄·처음 안내 동작을 게임에 넣었다(안내 모양은 내 시안 00-1d를 옮기는 중).
00-1d. **처음 안내 한 줄 시안 (V1-3, 2026-11-14)**: `flow.src.html`의 "안내" 버튼(주소 끝 `#guide`, `#guide-6`처럼 번호를 붙이면 그 안내에서 멈춤). 글은 기획자의 `src/data/guide.ts`를 그대로 읽는다. 모양: 폰 시트 윗가장자리 바로 위(아래쪽)에 뜨는 어두운 카드, 청록 테두리(2px `#58a8bd`), 청록 `처음` 딱지(`#96d6d8`), 글은 `t9` 두세 줄. 누르면 닫히고 7초 뒤 저절로 닫힌다(아래 청록 줄이 줄어든다). 아래에서 네 단계로 올라온다. 알림 한 줄(위쪽, 크림색, "보기")과는 자리·색·딱지가 모두 다르다. 폰이 열려 있을 때는 아래 탭 바로 위에 둔다. 처음 시작 화면의 설명 줄도 `START_NOTE`로 바꿨다(네 줄이 된다).
00-1c. **증권 앱 탭을 넷으로 (사용자 결정, 2026-11-14)**: `list.src.html`. 아래 탭이 `증권 / 시장 / 뉴스 / 내 정보`. **증권** 탭은 내 것만(보유·관심 두 개, "오늘 많이 움직였어요"는 뺐다). **시장** 탭은 모든 종목: 찾기 칸(늘 열려 있음), 정렬 버튼 하나(누를 때마다 `상승률순 ▲` ↔ `하락률순 ▼`, 다른 옵션 없음), 업종 줄, "모든 종목 100개" 한 줄, 목록. 빈 상태의 버튼은 "시장 보러 가기". 주소 끝 `#market` `#market-down` `#sector` `#find`. **맨 윗줄(48px)을 통째로 비웠다**: 왼쪽 앱 이름, 가운데 손잡이, 오른쪽 `크게`/`작게`(40px). 아래 내용(별, 찾기, 정렬)과 겹치지 않게 하려는 것이라, 폰 모드에서도 `작게`는 같은 자리(시트 안 맨 윗줄)다. 종목 화면·뉴스·내 정보 시안(`stock.src.html`, `phone.src.html`)의 윗줄은 아직 옛 높이(28px)다. **보유·관심에도 정렬 버튼**(사용자 요청): 고르기 줄의 오른쪽 끝, 시장 탭의 정렬 버튼과 같은 모양·같은 동작(상승률순 ↔ 하락률순, 탭마다 따로 기억). 종목이 한 줄뿐이면 숨긴다. 보유·관심 아래에 "전체 / 업종별" 줄을 두자는 사용자 제안은 넣지 않았다(가진 종목이 몇 개뿐이라 줄 하나가 늘 비어 보이고, 업종으로 찾는 일은 시장 탭이 맡는다. 사용자가 다시 원하면 넣는다).
00-1a. **앱 이름 "투스증권" (사용자 결정, 2026-11-14)**: 시트 왼쪽 위에 작은 이름표(`.brand`, 노란 점 + `t9` `--dim`)로 넣었다(`list.src.html`, `phone.src.html`). 폰 모드에서도 같은 자리. 알림 한 줄에는 위쪽에 "투스증권 알림"(14px). 종목 화면(`stock.src.html`)은 종목 이름이 머리라 넣지 않았다. 회사 장면 간판과 시세판 그림의 "달빛증권"은 이웃 회사로 그대로. 바뀐 종목 이름 셋(동현증권·은빈제과·건우치킨)의 글자도 뽑았다(`glyphs.js` 317자). **뉴스·내 정보·알림 아티팩트(`phone.src.html`)는 다시 올리지 않았다**(파일만 고침. 다음에 그 화면을 손볼 때 함께 올린다).
00-1b. **개발자가 만든 칸 둘을 채웠다 (2026-11-14)**: `scenes.ts`의 `focus`(폰 모드 작은 창에 보일 높이)를 장면 열한 개에 넣었다(캡처를 보고 잡은 값. 게임에서 보고 어긋나면 고친다). 주말·돌아옴 한 줄 묶음 다섯 개는 **써 두었지만 아직 넣지 못했다**: 넣으면 개발자의 시험 `src/ui/back.test.ts`가 "한 줄이 없다"를 기대해서 두 개가 깨진다. 글은 `docs/notes/dailylines-weekend-back.patch`에 있다(`git apply`로 들어간다). 개발자가 시험을 고치면 넣는다. **남은 것**: ① 마이너스 통장 날의 한 줄(개발자가 `DailyFlag`를 만들면 묶음 하나. 초안: "통장에 빨간불이 켜졌다. 신호등이었으면 좋겠다.", "마이너스 통장이 생겼다. 플러스 통장은 없나.", "빚도 자산이라던데. 누가 그랬더라."). ② 개발자가 `작게` 버튼을 작은 장면 창 오른쪽으로 옮겼다(종목 화면의 별과 겹쳐서). 시안(`list.src.html`)은 아직 시트 안에 있으니 맞춰 옮길 것. ③ 처음 30초 안내 화면(기획자 글을 기다림).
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
