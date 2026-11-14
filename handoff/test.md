# 테스터 인수인계

폴더 `stuck-again-today-test`, 브랜치 `test`. 공통 규칙은 [TEAM.md](../TEAM.md), 기획은 [GAME_DESIGN.md](../GAME_DESIGN.md)와 [ROADMAP.md](../ROADMAP.md).

## 테스터가 하는 일

1. **일 하나가 끝날 때마다**(리더 지시): 그 기능을 실제 게임에서 열어 기획서 규칙대로 되는지 확인하고, 화면을 캡처해 리더에게 보고한다.
2. **버전이 끝날 때**: 로드맵의 끝 기준을 점검하고, 처음 시작부터 하루를 끝까지 해 본다.
3. **날마다 한 번**: `npm test` 전체와 주요 화면 캡처로 예전에 되던 것이 깨졌는지 본다.
4. 고치지 않는다. 찾은 문제는 리더에게 보고한다(무엇이, 어떻게 하면 보이는지, 캡처, 기획서의 어느 규칙과 다른지, 누구 몫으로 보이는지).

## 도구

- 게임: `npm run dev` 또는 `npm run build` 후 `npx vite preview`. 크롬 헤드리스로 캡처(창 500×900):
  `"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --window-size=500,900 --virtual-time-budget=5000 --screenshot=<파일> <주소>`
- 주소 끝 `#…`로 원하는 상태에서 시작한다(개발자 인수인계의 "확인 방법"과 시험용 도구: 시간 넘기기·바로 가기·빠르게 감기).
- 검수 시나리오와 캡처 스크립트는 `tests/`에 둔다(테스터 파일). 캡처 그림은 저장소에 올리지 않는다.
- Windows에서 Node는 `C:\Program Files\nodejs`(셸에서 못 찾으면 `export PATH="/c/Program Files/nodejs:$PATH"`).

## 받은 부탁

- (없음)

## 진행 기록

- (2026-11-14) 테스터 세션을 만들기로 함(사용자 결정).
