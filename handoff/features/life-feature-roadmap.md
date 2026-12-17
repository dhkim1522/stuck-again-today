# 기능 그룹과 로드맵 결정

2026-12-17 · [전체 계획](../../ROADMAP.md) · [GitHub 마일스톤](https://github.com/dhkim1522/stuck-again-today/milestones)

## 범위와 재개 지점

기존 기능 보완 21개와 신규 후보 32개의 최종 선택이다. 35개를 포함하고 7개는 보류, 11개는 제외했다. 보류와 제외는 이슈로 만들지 않았다. 기능의 취지를 정한 기록이며 예시 속 인명·장면·금액은 확정 사양이 아니다. 발표 버전, 일정, 전체 착수 순서는 정하지 않았다.

착수할 기능의 상위 이슈에서 현재 동작과 완료 기준을 먼저 확인하고 그때 필요한 하위 이슈를 나눈다. 기존 #270의 하위 이슈 #271~#277은 재사용한다. #282는 퇴사 후의 일상까지 포함하는 장기 기능이다. 지금은 공개판을 변경하지 않는다.

## 포함 · 기존 15개, 신규 20개

| 선택 번호 | GitHub 상위 이슈 |
|---|---|
| 기존 1·4, 신규 2 | [#283 장중 콘텐츠와 소문의 결말](https://github.com/dhkim1522/stuck-again-today/issues/283) |
| 기존 2 | [#284 시장 밸런스와 투자 전략 검증](https://github.com/dhkim1522/stuck-again-today/issues/284) |
| 신규 3 | [#285 종목별 배당과 자동 입금](https://github.com/dhkim1522/stuck-again-today/issues/285) |
| 신규 5 | [#286 원하는 가격에 예약 매수·매도](https://github.com/dhkim1522/stuck-again-today/issues/286) |
| 신규 6 | [#287 내 매매내역과 월간·연간 통계](https://github.com/dhkim1522/stuck-again-today/issues/287) |
| 기존 6·7, 신규 7 | [#270 취업·이직과 상장기업 재직](https://github.com/dhkim1522/stuck-again-today/issues/270) |
| 기존 8, 신규 8 | [#282 퇴사·희망퇴직·전업투자와 재취업](https://github.com/dhkim1522/stuck-again-today/issues/282) |
| 기존 9 | [#288 부업 중 만나는 손님과 단골 이야기](https://github.com/dhkim1522/stuck-again-today/issues/288) |
| 기존 17, 신규 30 | [#289 은퇴 후 다시 만난 동료와 두 번째 직업](https://github.com/dhkim1522/stuck-again-today/issues/289) |
| 기존 10, 신규 17·18 | [#290 연애의 추억과 결혼·부부 공동자금](https://github.com/dhkim1522/stuck-again-today/issues/290) |
| 신규 19 | [#291 출산·육아와 아이의 성장](https://github.com/dhkim1522/stuck-again-today/issues/291) |
| 신규 14 | [#292 반려동물과 함께 사는 일상](https://github.com/dhkim1522/stuck-again-today/issues/292) |
| 기존 11 | [#293 가족 돌봄과 시간·비용 선택](https://github.com/dhkim1522/stuck-again-today/issues/293) |
| 신규 20·22 | [#294 친구 사이의 돈 이야기와 동창회](https://github.com/dhkim1522/stuck-again-today/issues/294) |
| 기존 12 | [#295 주거 선택과 내 집 마련](https://github.com/dhkim1522/stuck-again-today/issues/295) |
| 기존 13 | [#296 가구 쇼핑과 집 꾸미기](https://github.com/dhkim1522/stuck-again-today/issues/296) |
| 신규 10 | [#297 자동차 구매와 드라이브](https://github.com/dhkim1522/stuck-again-today/issues/297) |
| 기존 14, 신규 13 | [#298 특별한 주말 나들이와 여행](https://github.com/dhkim1522/stuck-again-today/issues/298) |
| 신규 16 | [#299 퇴근길 복권과 주말 추첨](https://github.com/dhkim1522/stuck-again-today/issues/299) |
| 기존 21 | [#300 평소 행동으로 발견하는 숨은 이야기](https://github.com/dhkim1522/stuck-again-today/issues/300) |
| 기존 19, 신규 23·27 | [#301 개인별 엔딩과 인생 칭호·신문](https://github.com/dhkim1522/stuck-again-today/issues/301) |
| 신규 24 | [#302 여러 인생의 장면을 모으는 앨범](https://github.com/dhkim1522/stuck-again-today/issues/302) |
| 신규 1 · 시장 | [#303 한국 시각에 맞춰 함께 거래하는 실시간 공동 시장](https://github.com/dhkim1522/stuck-again-today/issues/303) |
| 신규 1 · 커뮤니티 | [#304 실제 플레이어가 대화하는 종목 토론방](https://github.com/dhkim1522/stuck-again-today/issues/304) |

- 기존 1은 시간을 넘기기보다 장중 즐길 거리 확충으로 변경했다. 기존 8은 보류에서 장기 포함으로, 신규 19는 제외에서 포함으로 바뀌었다. 신규 20은 생활 이벤트 하나로만 반영한다.
- 신규 1 한 건은 공동 시장과 종목 토론방이라는 두 기능으로 나뉜다. 개인별 시장에 가상 대화를 추가하지 않는다. 공동 시장 전환 전에는 현재 시장 규칙을 유지한다.
- 배당은 종목별 정책과 실제 보유분에 따라 정산한다. 매매 기록은 별도 내역과 월간·연간 통계로 제공한다. 상장기업에 재직하면 기사 전 사내 소문을 들을 수 있다.
- 결혼·부부 공동자금과 출산·육아는 각각 독립된 기능이다. 반려동물은 따로 다룬다. 한 살씩 나이가 드는 규칙은 이번 결정으로 확정하지 않았다.

## 보류 · 기존 4개, 신규 3개

| 선택 번호 | 다시 볼 조건 |
|---|---|
| 기존 5 | 중요한 약속 중 보유 종목 속보. 이번 로드맵에선 보류한다. |
| 기존 15 | 경마장에 다시 출전한 말의 기록과 응원. 주말 콘텐츠를 확장한 뒤 검토한다. |
| 기존 16 | 나이별 전용 선택. 한 살씩 나이를 먹는 방식과 함께 검토한다. |
| 기존 18 | 옷에 남는 추억. 엔딩과 일대기를 확장한 뒤 검토한다. |
| 신규 4 | 공모주 청약. 공동 시장과 신규 상장 일정이 정해진 뒤 검토한다. |
| 신규 11 | 소비 습관의 고정비 전환. 주거와 자동차 유지비에 따른 부담을 먼저 본다. |
| 신규 12 | 과로·건강검진과 휴식. 휴일 콘텐츠가 늘어난 뒤 검토한다. |

## 제외 · 기존 2개, 신규 9개

- 기존 3 기업 재무제표와 상세 분석, 기존 20 지난 인생과의 성적 비교
- 신규 9 김대리 등 독립 조연 시스템, 신규 15 투자 사기 간파, 신규 21 친구에게 종목 추천
- 신규 25 다른 출발 조건, 신규 26 친구 랭킹, 신규 28 주식 끊기 다짐
- 신규 29 목돈 통장, 신규 31 가족에게 큰 선물, 신규 32 이혼과 재산 분할

관리 항목이나 계산을 과도하게 늘리는 초기 후보들은 선택 게이트 전에 걸렀다. 위 집계는 실제로 선택한 53개만 센다. 이전 결정 기록과 충돌하면 이 문서의 최종 선택을 따른다.

## 확인

[기능 로드맵](../../ROADMAP.md)에 6개 마일스톤과 상위 이슈 24개를 연결했다. 기존 #270·#282를 재사용하고 #283~#304를 신규 등록했다. GitHub 조회로 소속과 기존 하위 이슈 7개를 확인했다. 문서 작업으로 게임 코드와 저장 형식은 변경하지 않았다.
