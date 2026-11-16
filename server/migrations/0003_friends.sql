-- 친구 화면 (사용자 결정 2026-11-16, 기획서 7장 "친구 화면"): 접속, 공개 설정, 1:1 메시지, 차단, 도배 막기. 시각은 모두 ms.

-- 마지막 접속 신호 (게임 화면이 보이는 동안 1분마다)
ALTER TABLE users ADD COLUMN seen_at INTEGER;
-- 친구에게 내 기록 보이기 (1 켬, 0 끔: 끄면 친구에게 이름·색·코드만)
ALTER TABLE users ADD COLUMN pub INTEGER NOT NULL DEFAULT 1;

-- 1:1 메시지 (친구끼리만). lo·hi는 두 사람의 번호 (작은 것, 큰 것)
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lo INTEGER NOT NULL,
  hi INTEGER NOT NULL,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX messages_pair ON messages(lo, hi, id);
CREATE INDEX messages_unread ON messages(to_id, read_at);

-- 차단 (user_id가 blocked_id를 막았다)
CREATE TABLE blocks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, blocked_id)
);
CREATE INDEX blocks_blocked ON blocks(blocked_id);

-- 도배 막기: 사람마다 일의 종류마다 지금 창이 시작된 때와 그 안에서 한 횟수
CREATE TABLE rates (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  since INTEGER NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind)
);
