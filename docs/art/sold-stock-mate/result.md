# #355 내가 판 주식을 동기가 샀다

점심에 요동치던 선이 오후에는 휴대폰을 가로로 눕혀도 끝까지 평평하다. 상승과 하락은 두 잔의 커피와 자판기 안에 남은 캔 하나로 구분한다.

## 출처와 변환

- 기준 지침은 origin/main 130bc2cf의 designer 기록을 확인했다. [기획](../../game-2.0/sold-stock-story.md)과 [카드 대사](../../../src/data/stories/soldStockMate.ts)를 따랐다.
- 도구는 ImageGen이다. 프로젝트 소유 참고 그림만 입력해 이 게임에 사용할 목적으로 새로 생성했다. 생성물은 서비스 약관에 따라 프로젝트에서 사용한다.
- 참고 그림은 `src/assets/events/`의 `lunchBetPhones.webp`, `lunchBetCoffee.webp`, `lifeMessagesOffice.webp`다. 가는 갈색 펜선, 종이 결, 꿀빛 햇살과 청보라 그림자를 맞췄다. 인물과 신체, 글자, 상표, 계절 단서를 제외하고 물건을 가까이 잡도록 요청했다.
- 공통 원화는 `out/soldMate.png` 한 장이다. 1881×836 RGB PNG에 네 장면을 2×2로 생성했다. 원본 SHA-256은 `04cb0875b5a2a0a3d3cbd2f343a49a3c3b3544ea762321705265998f62f63b1c`이다.
- Sharp 0.35.6으로 아래 좌표부터 각각 927×412를 잘라 경계를 제외하고 900×400 WebP 품질 90으로 축소했다. 덧그림은 없다.

| 파일 | 시작점 (x, y) | 장면별 프롬프트 요지 | WebP SHA-256 |
|---|---|---|---|
| [soldMateLunch.webp](soldMateLunch.webp) | 6, 2 | 12:20 구내식당 쟁반 레일과 수저통 옆에 휴대폰 한 대, 붉은 등락선 하나 | `bbe490e5938ec4d44a62669756c4cd6d1f800ff138d8751dc8bb12ba3aed3139` |
| [soldMateUp.webp](soldMateUp.webp) | 948, 2 | 15:40 상승. 밝은 사무실 책상 모서리에 김이 오르는 종이컵 커피 두 잔 | `2b2e0010418122d60052cb37bc5c298f4f9f6936cb132f193309997571920205` |
| [soldMateDown.webp](soldMateDown.webp) | 6, 421 | 15:40 하락. 조용한 복도 자판기 불빛 아래 캔 하나, 빈 배출구 앞 동전 세 개 | `df0a2c5ce5ddafac222e48509158111af6b2870151ae63e65b0c2e02450a9af1` |
| [soldMateFlat.webp](soldMateFlat.webp) | 948, 421 | 15:40 보합. 비스듬한 가로 휴대폰 화면을 가로지르는 수평선 하나와 식은 커피 자국 | `810026942755a242da9774fb9d4ce95e5b7ff1f8bb84c9755a14e3181101ffa9` |

## 확인 결과

원화와 WebP 네 장을 직접 열고 Sharp로 전체 디코딩해 크기와 RGB 3채널을 확인했다. [390px 비교](compare.png)와 `out/compare320.png`에서 위부터 기존 점심 그림 두 장, 점심과 상승, 하락과 보합 순으로 대조했다. 작은 폭에서도 김 두 줄기와 동전 세 개, 휴대폰 긴 변에 평행한 직선이 구분된다. 신규 네 컷에 사람이나 글자, 상표는 보이지 않는다.

## 실행 제약

- `cat …/imagegen/SKILL.md`는 Operation not permitted로 실패했고 자동 승인 검토에서 읽기 권한 요청도 거절됐다. 내장 ImageGen 도구의 지침을 사용했다.
- `python3 -c 'import PIL'`은 ModuleNotFoundError로 실패해 Pillow 검사는 실행하지 못했다. `shasum -a 256 out/soldMate.png`는 libperl.dylib 로드가 차단됐다. 표의 해시는 Node.js crypto로 계산했다.
- `npm run test:assets`는 12건 중 3건 통과, 9건 실패했다. 실패 지점은 `tests/ui-image-assets.test.mjs:26`의 임시 폴더 생성 단계다. 이 검사는 제품 경로를 대상으로 하며 이번 시안은 제품에 등록하지 않았다. 제품 등록과 실제 게임 화면 검수는 메인 담당이다.
- 메인이 같은 폴더에서 `npm run test:assets`를 다시 실행해 12건 모두 통과했다. 위의 실패는 작업 환경의 임시 폴더 제한 때문이다.
