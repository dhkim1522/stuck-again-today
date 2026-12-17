# 나이 전환 원화와 이미지 검수

## 목표와 판정

- 공개 2.0에서 장 마감을 확정한 뒤 지난 선택을 두 컷으로 돌아보고, 다음 나이 07시 결산에 도착한다. 첫 출근과 마지막 출근에 쓰이는 승강장과 같은 문제가 있는 그림을 조사한다. 저장한 선택과 자막, 소리, 시간, 거래, 도착 저장 방식은 유지한다.
- 대상은 `src/assets`와 `public` 아래 게임 이미지다. 구판 재현과 기록용 시안은 보존한다. 아이콘, 표정·착장 조합, 날씨와 빛처럼 용도가 분명한 효과는 원화와 구분한다.
- [그림 연결](../../src/data/chapterInterludeClips.ts)과 [전환 화면](../../src/ui/ChapterInterlude.tsx)에서 정지화와 반복 파일을 모두 검사한다. 크기와 용량만으로 제작 방식을 판정하지 않는다.

## 출처 조사

- [초기 장면 제작 코드](../../docs/screens/game-2.0/story-scene-effects/chronicle-next/early/render.py)의 station_frames가 [기록용 승강장](../../docs/pixel/scene-station-morning.js)에서 주인공과 그림자를 지우고 렌더했다. 화면에는 사람이 거의 없고 자막은 붐비는 전철을 가리킨다.
- 같은 파일의 카페, 산책과 연락 장면, [후반 장면](../../docs/screens/game-2.0/story-scene-effects/chronicle-next/late/render.py), [이전 제작 코드](../../docs/screens/game-2.0/story-scene-effects/chronicle/late/render.py)의 인물과 소품도 확인한다. 은퇴 아침은 기상 원화에만 빛이 움직여 유지한다.

## 진행

기준 커밋 0a9fe86. 같은 상태의 320×568, 390×844에서 일시정지·재개, 동작 줄이기, 지연 로드와 도착을 비교한다.

## 범위를 정한 근거

- 변경 전 전환 그림 18장을 [시트](../../docs/screens/game-2.0/art-provenance/before.png)로 보고 시안 폴더와 바이트 단위로 대조했다. [초기판](../../docs/screens/game-2.0/story-scene-effects/chronicle/early/render.py)의 빈 카페와 동료, 현관과 빈 자리, 나머지 14장은 [수정판 전반](../../docs/screens/game-2.0/story-scene-effects/chronicle-next/early/render.py)과 [수정판 후반](../../docs/screens/game-2.0/story-scene-effects/chronicle-next/late/render.py)에 있던 파일과 같다.
- 승강장·병원·현관은 장면 대부분이 단순한 도형이다. 카페와 산책, 집과 회사에서는 인물이나 책상이 기존 배경과 다른 밀도로 그려졌다. 연락·약속·가계부에서는 그 차이가 손과 소품에 나타났다. 이 17장과 이 중 움직임이 있는 15장의 루프를 교체 대상으로 정했다.
- 플레이 배경과 엔딩, 사건·생활 수채화 114장, 로비와 주말, 대리운전, 옷장 시트도 비교했다. 같은 결함은 찾지 못했다. 엔딩처럼 처음 제작한 도구가 불분명한 그림은 제작 방식을 추정하지 않는다. [대리운전](weekday-designated-driver.md), [경마장](../../docs/screens/game-2.0/weekend-racecourse/assets/README.md), [의상](age-wardrobe-shop.md)은 별도 제작 기록이 있다.
- [사건 그림](../../src/ui/watercolor.ts)은 정상 로딩 시 이미지 파일을 쓰며, 오류·누락 때 구판 렌더러를 쓸 수 있다. 의도된 복구 동작, [기존에 확정한 도트](../../docs/pixel/ART_RULES.md), 아이콘과 작은 기호는 유지한다.

## 교체와 검수 방법

- [승강장](../../docs/art/interlude/platform.md), [만남과 산책](../../docs/art/interlude/people.md), [회사와 일상](../../docs/art/interlude/daily.md)에 ImageGen 제작 기록을 남겼다. 장 마감 후 [회고 그림](../../docs/screens/game-2.0/art-provenance/after.png)의 정지화와 루프를 함께 교체했다. 움직이는 부분은 원화 위의 조명과 반사광이다. 장면 전환 시점, 버튼과 사운드는 그대로다.
- 독립 검수에서 사진 모임, 주말 집 방문, 창가 정리에도 연인과의 산책과 매물 탐색을 보여 주던 문제를 확인했다. [세 전용 컷](../../docs/art/interlude/context.md)을 연결해 해당 생활 기록에서만 보이게 했다. 만남과 교제의 원래 경로는 기존 키를 유지한다. [회고 테스트](../../src/ui/chapterInterludeStory.test.ts)는 세 기록의 자막, 대체 설명과 이미지 경로를 검사한다.
- 전체 382개 중 기존 347개는 기준 시점의 파일로만 인정한다. 새 이미지 35개는 생성 원본 7장의 SHA-256과 제품 파일의 SHA-256을 구분한다. [다음 그림을 추가할 때](../../docs/art/README.md)와 [자동 검사](../../tests/ui-image-assets.test.mjs)를 참고한다. 원본을 자동 감별하거나 사람의 검토를 대신하는 기능은 없다.
- 빈 카페 불빛이 WebP 인코딩 과정에서 단일 프레임으로 남은 중간 결과를 프레임 검사로 발견했다. 촛불 영역을 조정한 결과는 정지화와 같은 첫 프레임부터 서로 다른 6개 프레임으로 반복한다.

## 비교 조건

- 기존 [나이 전환](../../docs/pixel/SCREEN_INDEX.md)에서 `ChapterInterlude`와 [같은 스타일](../../src/ui/chapterInterlude.css)을 사용한다. 별도 레이아웃과 예외는 없다. [재현 검사](../../tests/interlude-art-play.mjs)는 임시 Chrome에서 고정 시드의 29세 장 마감을 만들고 검수용 저장의 생활 기록만 비워 일상 회고를 연다. 일시정지 버튼은 계속 재생으로 바뀌며 다음 컷 버튼으로 35세 07시와 결산을 열고 닫는다.
- 320×568 [변경 전](../../docs/screens/game-2.0/art-provenance/before-320.png) · [변경 후](../../docs/screens/game-2.0/art-provenance/after-320.png) · [재생](../../docs/screens/game-2.0/art-provenance/motion-320.png) · [동작 줄이기](../../docs/screens/game-2.0/art-provenance/reduced.png)
- 390×844 [변경 전](../../docs/screens/game-2.0/art-provenance/before-390.png) · [변경 후](../../docs/screens/game-2.0/art-provenance/after-390.png) · [재생](../../docs/screens/game-2.0/art-provenance/motion-390.png) · [애니메이션 다운로드 지연](../../docs/screens/game-2.0/art-provenance/delayed.png)
- [갤러리 검사](../../tests/interlude-art-gallery.mjs)는 같은 컴포넌트에 실제 자막을 연결한다. 개별 생활 선택을 전체 생애에 걸쳐 다시 진행하는 검사와 구분한다.

| 생활 기록 | 320×568 | 390×844 |
|---|---|---|
| 사진 모임 | [사진사들](../../docs/screens/game-2.0/art-provenance/320-photoGroup.png) | [사진사들](../../docs/screens/game-2.0/art-provenance/390-photoGroup.png) |
| 주말 집 방문 | [빈집](../../docs/screens/game-2.0/art-provenance/320-leaseVisit.png) | [빈집](../../docs/screens/game-2.0/art-provenance/390-leaseVisit.png) |
| 창가 정리 | [창가](../../docs/screens/game-2.0/art-provenance/320-windowSeat.png) | [창가](../../docs/screens/game-2.0/art-provenance/390-windowSeat.png) |

## 통합 확인

- `npm run test:assets` 11개, `npm test` 947개, `npm run test:design`, `npm run build:chapters`를 통과했다. 전환 폴더의 37개 WebP는 모두 195×422다. 기존 은퇴 아침을 포함한 루프 16개는 첫 장과 정지화가 일치하고 다른 프레임이 있으며 계속 반복된다.
- 임시 Chrome에서 320×568과 390×844로 정지화 20장과 반복 파일 15개를 각각 디코딩했다. 갤러리 70개 화면과 29세에서 35세로 넘어가는 재생 14개 화면을 확인했다. 실제 기기와 모든 생애 선택 조합, 음향 청취는 이번 검사 범위에 포함하지 않았다.
