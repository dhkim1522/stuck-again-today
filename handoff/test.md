# 테스터 인수인계

테스트 서브에이전트가 읽는 인수인계. 서브에이전트는 맡을 때마다 새로 불려 최신 main의 임시 폴더에서 일하고, 끝낼 때 이 파일의 "지금 할 일"과 진행 기록을 고쳐 함께 올린다. 공통 규칙은 [TEAM.md](../TEAM.md), 기획은 [GAME_DESIGN.md](../GAME_DESIGN.md)와 [ROADMAP.md](../ROADMAP.md).

## 테스터가 하는 일

1. **일 하나가 끝날 때마다**(메인 세션이 맡김): 그 기능을 실제 게임에서 열어 기획서 규칙대로 되는지 확인하고, 화면을 캡처해 메인 세션에게 보고한다.
2. **버전이 끝날 때**: 로드맵의 끝 기준을 점검하고, 처음 시작부터 하루를 끝까지 해 본다.
3. **날마다 한 번**: `npm test` 전체와 주요 화면 캡처로 예전에 되던 것이 깨졌는지 본다.
4. 고치지 않는다. 찾은 문제는 메인 세션에게 보고한다(무엇이, 어떻게 하면 보이는지, 캡처, 기획서의 어느 규칙과 다른지, 누구 몫으로 보이는지).

## 도구

- 게임: `npm run dev` 또는 `npm run build` 후 `npx vite preview`. 크롬 헤드리스로 캡처(창 500×900):
  `"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --window-size=500,900 --virtual-time-budget=5000 --screenshot=<파일> <주소>`
- 주소 끝 `#…`로 원하는 상태에서 시작한다(개발자 인수인계의 "확인 방법"과 시험용 도구: 시간 넘기기·바로 가기·빠르게 감기).
- 검수 시나리오와 캡처 스크립트는 `tests/`에 둔다(테스터 파일). 캡처 그림은 저장소에 올리지 않는다.
- Windows에서 Node는 `C:\Program Files\nodejs`(셸에서 못 찾으면 `export PATH="/c/Program Files/nodejs:$PATH"`).

## 받은 부탁

- (없음)

## 지금 할 일 (새 세션이 바로 이어서)

1. **날마다 회귀**: `export PATH="/c/Program Files/nodejs:$PATH"; node tests/baseline.mjs`(vitest·빌드·주요 화면 16장 캡처, 콘솔 오류가 있으면 실패). 빌드를 이미 했으면 `--quick`. 캡처는 `tests/out/baseline/`(올리지 않음).
2. **V2 검수 다시 돌리기**(`npm run build` 뒤): `node tests/v2-check.mjs`(갈림길·차 갈림길·월급날·겨울·알림 묻기·설치, 진짜 저장으로 이사까지), `node tests/notify-check.mjs`(켜 둔 동안의 알림, 약 1분), `npx tsx tests/fork-money.ts`(갈림길 돈 계산). 캡처 모음 한 장: `node tests/gallery-merge.mjs` → `tests/out/all.html`을 아티팩트로.
3. **아직 못 본 것(그림·화면이 생기면)**: 사건 도감 화면(지금 화면이 없어 기록만 시험으로 확인), 차 안 출퇴근 장면(`-drive`, 지금은 지하철 그대로), 상한가 날·크게 물린 날·대박 날 장면(게임에서 그 때를 만드는 주소 꼬리표가 없어 눈으로 못 봄), 벚꽃·장마·낙엽·크리스마스 덧입히기.
4. 그다음부터는 메인 세션이 맡기는 대로 일마다 검수.

## 검수 도구 (`tests/`)

- `lib/chrome.mjs`: 외부 패키지 없이 크롬을 원격 디버깅으로 조종(주소 열기, 글자로 단추 누르기 `clickText`·정확히 `clickExact`, 캡처, 한 장짜리 모음 만들기). `startPreview`가 `vite preview`(4180)를 띄운다.
- `baseline.mjs`, `v2-check.mjs`, `notify-check.mjs`, `fork-money.ts`, `gallery-merge.mjs`, `probe.mjs`(주소 꼬리표 여럿의 날짜·화면 찾기).
- **배운 것**: ① 게임은 창을 떠날 때 지금 상태를 다시 저장하므로, 저장(localStorage)을 고치려면 게임이 없는 같은 주소의 파일(`manifest.webmanifest`)로 옮겨 놓고 고친다. ② 시험 주소(`#HHMM…`)는 시계가 고정이라 시험 도구의 +10분이 움직이지 않는다. 시간을 흘리려면 `-x60`(60배; `-x600`은 한 번에 10분이라 알림·소식 판정이 건너뛴다). ③ "받을래요"는 "안 받을래요"에도 들어 있어 `clickExact`. ④ 날짜 찾기: `#1830-d7`이 11/25(월급날), `-d12`가 12/2(겨울).

## 진행 기록

- (2026-11-14) 테스터 세션을 만들기로 함(사용자 결정).
- (2026-11-14) 바탕 만들기와 V2 첫 검수 끝. vitest 148개·빌드 통과, 화면 캡처 스크립트와 검수 시나리오를 `tests/`에 남김. 기획서와 다른 것은 메인 세션 보고에(투룸·갈림길·알림·설치·월급날·겨울은 기획대로, 다른 점은 월급날 장면 폰 숫자·차 장면 없음·특별 장면 3종 확인 수단 없음).
