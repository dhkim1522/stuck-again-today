# 장소별 배경음과 생활 효과음

## 결정과 범위

집에서 저녁 활동을 고를 때는 집 음악을 이어 간다. 장소가 바뀌면 그곳의 선율로 전환한다. 짧은 조작마다 곡을 바꾸지 않는다. 기존 도트 게임의 합성 방식과 배경음·효과음 개별 설정을 유지한다. 화면·거래·보수·저장 구조와 주말 선택 규칙은 그대로 둔다.

| 진입과 다음 행동 | 음악과 효과 | 확정과 복귀 |
| --- | --- | --- |
| 결산 닫기 → 생활하기 → 분류·상세 | 집 음악 위에 수첩과 분류 전환음 | 읽거나 닫기만 하면 완료음이 없다. |
| 가게 마감 또는 절약 → 장부·잠자기 | 마감 소리와 입금음, 절약은 연필·동전 소리 | 저장에 성공한 선택에만 붙인다. 당일 기록을 다시 봐도 반복하지 않는다. |
| 부업 → 대리운전 → 영수증 | 짧은 주행 동안 시동·신스와 방향지시등, 비 오는 날 빗소리 | 주행을 넘기면 주행 효과를 멈춘다. 이어하기에서 이미 확정한 수입을 다시 울리지 않는다. |
| 주말 선택 → 경마장 → 베팅 또는 관전 → 아침 | 출전표와 경주에 같은 곡을 쓰고 출발·말발굽·관중·결승 소리를 구분한다. | 경주를 넘기면 남은 효과를 멈춘다. 저장된 결과 복귀는 경주를 재생하지 않는다. |
| 내 정보 → 옷장 상점 → 상품 선택·구매 → 옷장 | 상점 음악을 유지하며 옷걸이와 결제, 피팅을 구분한다. | 구매 확정 후 결제음을 내고 취소·잔액 부족과 구분한다. |

[음악 데이터](../../src/data/music.ts) · [효과음 데이터](../../src/data/sounds.ts) · [장면 선택](../../src/ui/App.tsx) · [음악 전환](../../src/ui/music.ts) · [효과 재생](../../src/ui/sound.ts)

## 기준

- 경마장 「출발선의 모래」는 132 BPM, 옷장 상점 「유리문 너머」는 102 BPM으로 각 32마디다. 별도의 쉼 마디 없이 반복한다. 두 장소에서 나올 때는 시간과 장면에 맞는 원래 곡으로 전환한다.
- 생활 창을 열거나 탭을 바꾸고 결제를 확인하는 동안 같은 곡의 다음 마디가 이어지는지 Web Audio의 연결과 재생 시각으로 확인한다. 짧은 효과음은 소리가 꺼져 있거나 탭이 숨겨진 동안 재생하지 않는다.
- 경고·입금 확인과 주행·질주 중 효과가 서로 가리지 않게 재생 순서와 소리를 낮추는 조건을 구분했다. 기존 주행의 깜빡이, 경주 출발음과 결산은 유지한다.
- 직전 공개판을 별도로 측정했을 때 위기 결산 소리는 평소 결산의 65%로 설계되어 일반 효과음 크기 검사에서 작은 소리로 분류됐다. 두 결산의 음량은 유지하고 검사를 실제 피크 비율과 상대 음량의 비교로 바꿨다. 주행·빗소리·관중·말발굽은 지속 시간과 배경 역할에 맞는 별도 크기를 검증한다.

## 다시 확인하기

```sh
npm test -- --maxWorkers=4
npm run build:chapters
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npx tsx src/tools/soundcheck.ts
npm run test:ui
node tests/chapter-daily-play-check.mjs
RACE_SHOTS=out/place-audio/production/race node tests/weekend-race-play.mjs
DRIVE_SHOTS=out/place-audio/production/drive node tests/designated-driver-play.mjs
PLACE_AUDIO_SHOTS=out/place-audio/production/shop node tests/place-audio-shop-play.mjs
RECOVERY_SHOTS=out/place-audio/production/recovery node tests/chapter-recovery-play.mjs
```

직전 공개판의 2.0 빌드 경로를 `OLD_BUILD`에 두고 같은 주소에서 저장과 캐시를 유지한 채 업데이트를 확인한다.

```sh
RECOVERY_KEEP_SW=1 RECOVERY_COMPAT_OLD_BUILD="$OLD_BUILD" RECOVERY_COMPAT_SHOTS=out/place-audio/production/compat-sw node tests/chapter-recovery-compat-check.mjs
```

## 적용 전 검수

- 직전 공개판 `index-CJEXputi.js`에서 2.0 `index-DfUzeSMg.js`로 변경했다. CSS와 그림은 그대로다. 브라우저와 헤드리스 테스트에서 직접 기록한 소리를 확인했다. 휴대폰 실기기의 스피커와 이어폰은 미검증이다.
- 320×568, 390×844에서 [경마장](../../tests/weekend-race-play.mjs), [옷장 상점](../../tests/place-audio-shop-play.mjs), [대리운전](../../tests/designated-driver-play.mjs), [가게 마감과 절약](../../tests/chapter-recovery-play.mjs) 재생을 통과했다. 선택과 취소, 저장 실패, 건너뛰기와 이어하기, 배경음·효과음 네 설정 조합, 창 숨김과 복귀를 경로별로 검사했다. 기본 화면 58개와 하루 진행 회귀도 통과했다.
- 실행 기록과 화면은 작업 폴더의 `out/place-audio/production`에 있다. 같은 폴더 아래 `race/race-audio.json`, `shop/shop-audio.json`, `drive/drive-audio.json`, `recovery/evening-audio.json`에서 전환 시점과 재생 횟수를 확인할 수 있다.
- 브라우저가 실제로 합성한 경마장·상점·빗길 운전·가게 마감·절약 구간을 순서대로 붙인 로컬 미리듣기는 `out/place-audio/place-audio.mp3`다. 이 파일만 10dB 올렸고 게임의 소리 설정과 기본 음량은 유지했다.
- 기존 브라우저의 서비스 워커와 캐시를 유지한 상태에서 직전 공개판에서 44,650원에 매수한 저장을 열었다. 같은 시세로 추가 매수한 뒤 다시 접속해 잔고 4,885,700원과 장부를 확인했다.
- 독립 검수자는 두 크기의 화면과 진입·선택·복귀 기록을 확인했다. 검수자 환경은 오디오 입력을 지원하지 않아 메인이 다섯 장면의 실제 게임 출력을 따로 들었다.
- 여러 브라우저와 전체 테스트를 동시에 실행했을 때 기존 장기 테스트 5건이 시간을 초과했다. 제한 시간과 테스트 내용은 유지하고 전체를 워커 4개로 분리 실행해 70개 파일 785건 모두 통과했다. 2.0 빌드를 다시 만들어 검수본과 배포 디렉터리의 각 파일이 같은지도 확인했다.
- Chrome 음향 검사에서 기존·신규 효과음과 음악, 장면 혼합을 통과했다. 네 장면의 혼합 피크는 0.104~0.137이고 파형 단절은 없었다. 검사기 자체 시험에서는 일부러 넣은 단절 두 곳을 일반 파형·혼합 경계·필터 파형에서 각각 모두 검출했다. 결과는 `out/place-audio/soundcheck-final.log`에 있다.

## 2026-12-14 공개 반영

[PR #226](https://github.com/dhkim1522/stuck-again-today/pull/226)을 `c47fe07`로 병합하고 [기존 공개 주소](https://stuck-again-today.dhplay.workers.dev/) 루트의 2.0 웹 Worker를 `6cbdcc77-99d9-476d-a7d2-73389317c98f`로 갱신했다. 검수본과 동일한 디렉터리를 사용해 3개 파일을 올리고 294개를 재사용했다. API와 저장 규격은 유지했다.

```sh
site=https://stuck-again-today.dhplay.workers.dev/
RACE_SITE="$site" RACE_SHOTS=out/place-audio/public/race node tests/weekend-race-play.mjs
DRIVE_SITE="$site" DRIVE_SHOTS=out/place-audio/public/drive node tests/designated-driver-play.mjs
PLACE_AUDIO_SITE="$site" PLACE_AUDIO_SHOTS=out/place-audio/public/shop node tests/place-audio-shop-play.mjs
RECOVERY_SITE="$site" RECOVERY_SHOTS=out/place-audio/public/recovery node tests/chapter-recovery-play.mjs
```

공개판 파일 297개의 SHA-256이 검수본과 일치했다. 별도 저장을 쓴 Chrome 159에서 두 화면 크기로 경마·운전·상점·저녁 생활 검사를 통과했다. 대표 캡처 네 장도 로컬 검수본과 바이트 단위로 일치했다. 가게 마감 후 상환 결산을 거쳐 다시 주식을 매수하는 경로도 확인했다.

공개 동시 검사의 첫 상점 실행에서 390px에서 320px로 바꾸자마자 메뉴를 눌렀을 때 설정 탭을 찾지 못했다. 같은 빌드에서 단독 재실행은 통과했다. [상점 검사](../../tests/place-audio-shop-play.mjs)에서 브라우저와 실제 게임 영역이 새 크기와 일치하고 두 프레임 뒤에도 유지된 상태에서 버튼 좌표를 구하게 했다. 기존 판정과 클릭 횟수는 유지했다. 이 수정 뒤 로컬과 공개판을 동시에 실행해 모두 통과했고, 소리를 끈 320px 보유 의상 화면도 일치했다. 결과는 `out/place-audio/stable-local`과 `out/place-audio/stable-public`에 있다. 이후 게임 빌드 변경은 없다.
