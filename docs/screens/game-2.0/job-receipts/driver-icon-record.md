# 대리운전 완료 아이콘 제작 기록

- 파일: `src/assets/evening/driver.svg` · 32×32 viewBox · 투명 배경 · 정면 고정 프레임 1개.
- 표시: 가게 마감의 `shop.svg`와 같이 남색 44×44px 상자 안에 32×32px로 중앙 정렬한다. 목록·상세에도 같은 SVG를 쓴다. 픽셀 경계 유지를 위해 `shape-rendering="crispEdges"`를 지정했다.
- 판단: 일반 승용차의 앞모습을 선택했다. 밝은 앞유리와 따뜻한 양쪽 전조등으로 작은 크기에서 차를 식별하게 했으며, 차종·택시·브랜드 표식은 없다. `shop.svg`의 어두운 외곽선과 회청색, 크림·금빛 색을 참조했다.
- 출처: 프로젝트 기존 `shop.svg`를 시각 기준으로 직접 작성한 기하 도형 SVG. 외부 이미지·생성 이미지·외부 라이선스 없음. 프로젝트 자산과 같은 조건으로 사용.
- 확인: Chromium에서 [기존 가게 아이콘과 실제 크기 및 확대 비교](driver-icon-preview.png)를 열어 확인했다. 완료 창 바탕과 상자 색을 재현한 미리보기이며 실제 게임 빌드 캡처는 아니다. 기존 완료 창 기준은 `docs/screens/game-2.0/evening-shifts/driver-proposed-390.png`, `shop-proposed-390.png`.
- 기술 검사: Chrome Canvas로 원본을 32×32 PNG로 렌더 후 `create-game-assets/scripts/asset_report.py --expect-size 32x32 --require-alpha --max-colors 16 --json` 통과. RGBA, 색상 10개, 투명 픽셀 518개, 내용 영역 (2,6)~(29,27). 확대 체커보드 접촉 시트도 열어 확인했다. 검사 및 접촉 시트 임시 경로 `out/job-receipts/art/qa.json`, `out/job-receipts/art/contact.png`.
- 상태: 기술 검사 통과. Chromium 320×568 및 390×844의 목록, 상세, 완료에서 SVG와 같은 픽셀로 표시됨을 확인했다. [상세](driver-details.png) · [완료](drive-119min.png)
