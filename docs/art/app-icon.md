# 앱 아이콘

2027-01-01부터 쓰는 앱·웹·스토어 아이콘은 승인된 로비 원화 [commute.png](redesign/commute.png)에서 주인공을 잘라 크기만 바꾼 것이다. 다시 그리거나 색을 바꾸지 않았다.

- 원본 SHA-256 `a3a01aa3261f50a1b76701923f3d7d73620c9122e4ce13f571cbd6d9c0653aaf`. 프로젝트에서 이미 쓰는 로비 원화이며 새 외부 그림은 없다.
- 변환은 [export-lobby.py](../pixel/launch-icon-preview/export-lobby.py)에 모여 있다. 자르는 범위는 쓰임별로 다르다: 일반 아이콘 171픽셀, 웹 maskable 180픽셀, Android adaptive 236픽셀, 브라우저 탭 80픽셀(정사각형 한 변, 원화 기준).
- 결정과 검수는 [인수인계](../../handoff/features/icon-hero-match.md)에 있다.
