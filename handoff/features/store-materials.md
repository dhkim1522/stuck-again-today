# 스토어 등록 자료 갱신

## 목표와 범위

2026-12-12에 만든 스토어 자료를 현재 2.0과 결제 결정에 맞춘다. 제품 화면과 동작은 바꾸지 않는다.

## 한 일 (2026-12-31)

- 스크린샷: 옛 화면을 지우고 iPhone 6.9형과 Android 전화용 8장씩을 다시 찍었다. 실제로 매매해 나온 화면이며 합성하거나 수치를 바꾸지 않았다. [capture-store-shots.mjs](../../src/tools/capture-store-shots.mjs)
- 문구: [등록 문구](../../docs/mobile-store/listing-ko.md), [개인정보·이용 안내·지원](../../docs/mobile-store/policy-support-ko.md), [등급분류 자료](../../docs/mobile-store/rating-evidence.md)를 고치고 [등급 문의 글](../../docs/mobile-store/rating-inquiry-ko.md) 초안을 썼다. 문의 글은 보내지 않았다.
- 결제: 29세 무료, 35세부터 2,900원 한 번 결제([결정](age-unlock-plan.md))를 반영했다. 구매·복원·환불 문구는 제출 전에 실제 스토어에서 시험하며 대조한다. [구현](age-unlock.md)

## 확인한 조건과 남은 확인

- Apple의 한국 세금 정보는 사업자등록번호나 국세청 고유번호를 요구하고, Google은 유료 앱을 파는 한국 사업자에게 사업자등록번호와 통신판매업 신고번호를 적게 한다. 도움말 요약으로 확인했으며 개인의 예외는 찾지 못했다. [Apple](https://developer.apple.com/kr/help/app-store-connect/manage-tax-information/provide-tax-information/) · [Google](https://support.google.com/googleplay/android-developer/answer/6223646)
- 게임제작업 등록이 개인에게도 필요하다는 민간 안내가 있다. 법 조문과 통신판매업 신고 면제 기준은 확인하지 못했다. 구청과 세무서에 문의한다. [안내](https://toss.im/apps-in-toss/blog/game-developer-registration-guide)

## 검수 상태

- 스크린샷 16장의 크기(1320×2868, 1080×1920)와 알파 없음을 확인하고 모두 열어 봤다. 문구의 글자 수가 스토어 한도 안에 있다.
- 생활 장면과 엔딩의 기억 문장은 무난한 기본 내용이다. 더 끌리는 장면은 제출용 최종 촬영 때 다시 고른다.
- 스토어 콘솔 업로드는 하지 않았다.

## 다음 할 일

1. 사용자가 스크린샷과 소개 문구를 확인한다.
2. 운영자 이름과 문의 이메일을 정한다.
3. 결제 구현 뒤 구매 화면과 문구를 대조하고 최종 앱으로 다시 찍는다.
