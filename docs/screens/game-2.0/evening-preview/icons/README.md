# 저녁 시안 콘텐츠 아이콘

- `shop.svg`: 밤의 상점 입면, 코랄 어닝과 따뜻한 창·유리문.
- `savings.svg`: 오른쪽을 보는 분홍 돼지 저금통과 금화.
- 출처: 이 시안을 위해 직접 작성한 오리지널 SVG. 외부 에셋·이모지 미사용. 프로젝트에서 사용 가능.
- 규격: 각각 32×32 투명 정적 SVG, 정수 좌표 그리드, `shape-rendering="crispEdges"`. 32~48px 표시용. 게임 UI의 남색 위에 맞춘 따뜻한 밝은색과 푸른 그림자.
- QA: resvg로 32×32 PNG 변환 후 `asset_report.py --expect-size 32x32 --require-alpha --max-colors 24 --json` 통과(상점 17색, 저금통 12색, 투명 픽셀 포함). `build_preview_sheet.py` 확대 시트 및 남색 패널 위 32·48px 미리보기를 열어 형태 확인.
- 확인 산출물: `out/evening-icons/sheet.png`, `out/evening-icons/panel.png`. 이 파일들은 임시 QA 출력물이다.
- 구현 전달: 콘텐츠 그림으로 사용하며 조작 아이콘과 별도로 다룬다. 32px에서는 정수 배율이 가장 선명하고 48px에서는 브라우저의 픽셀 경계 렌더링을 확인한다. 제품 화면 연결과 실제 기기 확인은 아직 하지 않았다.
