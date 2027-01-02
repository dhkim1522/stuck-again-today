# #363 동거와 결혼 · 이야기 카드 두 장

정책 기준은 origin/main `130bc2cf`다. [가족 이야기 11절](../../game-2.0/family/story.md#그림)의 1·2번을 제작했다.

## 원화와 사용 권리

두 그림 모두 이 게임에서 사용하기 위해 OpenAI ImageGen으로 새로 생성한 일러스트다. 사용 권리는 OpenAI 출력물 이용 조건을 따른다. 외부 사진이나 별도 소재는 사용하지 않았다. 두 요청 모두 저장소의 `src/assets/events/` 아래 `lifeDinnerStory.webp`, `lifeMessagesHomeNight.webp`, `lifeWedding.webp`를 참고 이미지로 넣었다.

공통으로 가로 9대 4 화면에 가는 갈색 펜 선과 수채화 종이 질감, 따뜻한 조명과 청보라색 그늘을 살렸다. 사람과 손, 뒷모습, 글자, 상표는 제외했다.

- [familyPot](familyPot.webp) — 29·35·45·55·67세 공용. 가스레인지에 뚜껑을 닫은 큰 4인용 양수 냄비를 놓고 옆 행주에 금속 숟가락과 나무 숟가락을 모았다. 집 구조나 계절, 먹을 사람 수를 드러낼 창밖 풍경과 음식, 자리별 상차림을 생략했다.
- [weddingHall](weddingHall.webp) — 금요일 저녁 예식장 복도. 반쯤 열린 나무문에서 바닥으로 쏟아지는 빛, 분홍색 무지 리본을 단 축하 화환, 창밖의 저녁 도시를 담았다. 이야기상 예식장에 가는 `marry-day`의 「남들만큼」 분기에 맞는다.

원화는 각각 1881×836 RGB PNG다. Sharp로 전체 구도를 유지해 900×400 불투명 WebP로 축소했다. 품질은 90이며 덧그림이나 색 보정은 없다.

| 파일 | SHA-256 |
|---|---|
| `out/familyPot.png` | `b510a385c89bbb06a0775c1d32984afbf98565dacd0c2f8373e618716fea7ed2` |
| `familyPot.webp` | `41bb433d704849716783c08201b1732d9cb5cd8488d333e9d64234f5789a626c` |
| `out/weddingHall.png` | `2247bdbf8548bd4681abf5e9c7032e738c8e0f22128fe378eb2c5ea1922f9bcc` |
| `weddingHall.webp` | `b517a918eff0267ccb2ec1e0239e1428a78939914ed637cfb6f4798b13fc2803` |
| `compare.png` | `aaa27dfa12d808c1da740c5131f77928fb1be4b47937de48b4926d06e90a80dc` |

## 검수

[비교표](compare.png)는 왼쪽이 기존 그림, 오른쪽이 새 그림이다. 위에서부터 냄비 390·320px, 예식장 390·320px 순이다. 원화, WebP와 비교표를 직접 열었다. 작은 폭에서도 냄비와 두 숟가락의 재질 차이, 화환과 문틈의 빛이 보인다. 리본에 글자가 없고 두 그림에 인물이 없다.

자동 승인 심사에서 imagegen 스킬 문서 접근이 거절됐다. 내장 ImageGen 도구와 저장소 그림 지침을 사용했다. Pillow가 없어 스킬의 Python 검사기는 실행하지 못했다. Sharp로 두 파일의 디코딩, 규격과 불투명 여부를 확인했다.

`TMPDIR="$PWD/out" npm run test:assets`로 기존 제품 검사 12개가 통과했다. 새 그림은 문서 폴더에만 있어 제품 검사 대상에 아직 포함되지 않는다. 제품 등록과 실제 카드 화면 검수는 메인 작업에 남아 있다.
