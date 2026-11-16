-- 세상이 새로 열렸다 (사용자 결정 2026-11-17): 게임 세상을 2026년 1월 첫 거래일부터 다시 시작하고, 기존 기록은 모두 새로 시작한다.
-- 계정·친구·친구 코드·메시지·차단·복권·선물·알림 구독은 그대로 두고, 게임 날짜에 묶인 것만 지운다:
-- 이어 하기 저장, 친구에게 보이는 지금 상태, 빠르기 검사의 기준(다음에 올리는 스냅샷이 새 기준), 앞으로 보낼 알림 계획(게임이 다시 올린다).
-- 이 판 뒤의 게임은 저장·스냅샷에 world(시작 날짜)를 붙이고, 서버는 지금 세상이 아니면 받지 않는다(src/index.ts oldWorld).
DELETE FROM saves;
DELETE FROM snapshots;
UPDATE users SET pace_day = NULL, pace_at = NULL;
DELETE FROM push_plans;
